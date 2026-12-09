import uuid
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import (
    BookCopy,
    CirculationRequest,
    CopyStatus,
    Fine,
    FineStatus,
    Loan,
    LoanStatus,
    Notification,
    RequestStatus,
    RequestType,
    Reservation,
    ReservationStatus,
    User,
)
from app.services.audit import log_action
from app.services.settings_svc import get_or_create_settings


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def receipt_code(prefix: str = "RCP") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10].upper()}"


def resolve_copy(db: Session, copy_uid: str | None = None, accession_number: str | None = None) -> BookCopy:
    copy = None
    if copy_uid:
        uid = copy_uid.strip()
        if "/scan/" in uid:
            uid = uid.rstrip("/").split("/scan/")[-1]
        copy = db.query(BookCopy).filter(BookCopy.copy_uid == uid).first()
    if not copy and accession_number:
        copy = db.query(BookCopy).filter(BookCopy.accession_number == accession_number.strip()).first()
    if not copy:
        raise HTTPException(status_code=404, detail="Book copy not found")
    return copy


def count_active_loans(db: Session, student_id: int) -> int:
    return (
        db.query(Loan)
        .filter(Loan.student_id == student_id, Loan.status.in_([LoanStatus.ACTIVE, LoanStatus.OVERDUE]))
        .count()
    )


def sync_overdue(db: Session) -> None:
    now = utcnow()
    loans = db.query(Loan).filter(Loan.status == LoanStatus.ACTIVE, Loan.due_at < now).all()
    for loan in loans:
        loan.status = LoanStatus.OVERDUE


def notify(db: Session, user_id: int, title: str, message: str, link: str | None = None) -> None:
    db.add(Notification(user_id=user_id, title=title, message=message, link=link))


def create_request(
    db: Session,
    student: User,
    request_type: RequestType,
    copy_uid: str | None = None,
    accession_number: str | None = None,
    notes: str | None = None,
) -> CirculationRequest:
    sync_overdue(db)
    copy = resolve_copy(db, copy_uid, accession_number)
    settings = get_or_create_settings(db)

    pending = (
        db.query(CirculationRequest)
        .filter(
            CirculationRequest.student_id == student.id,
            CirculationRequest.copy_id == copy.id,
            CirculationRequest.request_type == request_type,
            CirculationRequest.status == RequestStatus.PENDING,
        )
        .first()
    )
    if pending:
        raise HTTPException(status_code=400, detail="Duplicate pending request already exists")

    if request_type == RequestType.ISSUE:
        if copy.status != CopyStatus.AVAILABLE:
            raise HTTPException(status_code=400, detail="Copy is not available for issue")
        active_on_copy = (
            db.query(Loan)
            .filter(Loan.copy_id == copy.id, Loan.status.in_([LoanStatus.ACTIVE, LoanStatus.OVERDUE]))
            .first()
        )
        if active_on_copy:
            raise HTTPException(status_code=400, detail="Copy already has an active loan")
        if count_active_loans(db, student.id) >= settings.max_active_loans:
            raise HTTPException(
                status_code=400,
                detail=f"Borrowing limit reached ({settings.max_active_loans} books)",
            )
        unpaid = (
            db.query(Fine)
            .filter(Fine.student_id == student.id, Fine.status == FineStatus.PENDING)
            .count()
        )
        if unpaid > 0:
            raise HTTPException(status_code=400, detail="Clear outstanding fines before borrowing")

    elif request_type in (RequestType.RETURN, RequestType.RENEWAL):
        loan = (
            db.query(Loan)
            .filter(
                Loan.copy_id == copy.id,
                Loan.student_id == student.id,
                Loan.status.in_([LoanStatus.ACTIVE, LoanStatus.OVERDUE]),
            )
            .first()
        )
        if not loan:
            raise HTTPException(status_code=400, detail="No active loan found for this copy")
        if request_type == RequestType.RENEWAL:
            if loan.renewed_count >= settings.max_renewals:
                raise HTTPException(status_code=400, detail="Renewal limit reached")
            waiting = (
                db.query(Reservation)
                .filter(
                    Reservation.book_id == copy.book_id,
                    Reservation.status.in_([ReservationStatus.WAITING, ReservationStatus.READY]),
                )
                .count()
            )
            if waiting > 0:
                raise HTTPException(status_code=400, detail="Cannot renew: another student has a reservation")

    req = CirculationRequest(
        student_id=student.id,
        copy_id=copy.id,
        request_type=request_type,
        status=RequestStatus.PENDING,
        notes=notes,
        loan_id=None,
    )
    if request_type in (RequestType.RETURN, RequestType.RENEWAL):
        loan = (
            db.query(Loan)
            .filter(
                Loan.copy_id == copy.id,
                Loan.student_id == student.id,
                Loan.status.in_([LoanStatus.ACTIVE, LoanStatus.OVERDUE]),
            )
            .first()
        )
        req.loan_id = loan.id if loan else None

    db.add(req)
    log_action(
        db,
        actor_id=student.id,
        action=f"request_{request_type.value}",
        entity_type="circulation_request",
        details=f"copy={copy.copy_uid}",
    )
    notify(
        db,
        student.id,
        f"{request_type.value.title()} request submitted",
        f"Your {request_type.value} request for accession {copy.accession_number} is pending librarian approval.",
        "/student/requests",
    )
    db.commit()
    db.refresh(req)
    return req


def approve_request(db: Session, librarian: User, request_id: int, approve: bool, notes: str | None = None) -> CirculationRequest:
    sync_overdue(db)
    req = db.get(CirculationRequest, request_id)
    if not req or req.status != RequestStatus.PENDING:
        raise HTTPException(status_code=400, detail="Request not found or not pending")

    req.reviewed_by = librarian.id
    req.reviewed_at = utcnow()
    req.notes = notes or req.notes

    if not approve:
        req.status = RequestStatus.REJECTED
        notify(db, req.student_id, "Request rejected", f"Your {req.request_type.value} request was rejected.", "/student/requests")
        log_action(db, actor_id=librarian.id, action="reject_request", entity_type="circulation_request", entity_id=str(req.id))
        db.commit()
        db.refresh(req)
        return req

    copy = db.get(BookCopy, req.copy_id)
    settings = get_or_create_settings(db)

    if req.request_type == RequestType.ISSUE:
        if copy.status != CopyStatus.AVAILABLE:
            raise HTTPException(status_code=400, detail="Copy no longer available")
        existing = (
            db.query(Loan)
            .filter(Loan.copy_id == copy.id, Loan.status.in_([LoanStatus.ACTIVE, LoanStatus.OVERDUE]))
            .first()
        )
        if existing:
            raise HTTPException(status_code=400, detail="Duplicate issuance prevented")
        if count_active_loans(db, req.student_id) >= settings.max_active_loans:
            raise HTTPException(status_code=400, detail="Student borrowing limit reached")

        loan = Loan(
            student_id=req.student_id,
            copy_id=copy.id,
            issued_by=librarian.id,
            status=LoanStatus.ACTIVE,
            issued_at=utcnow(),
            due_at=utcnow() + timedelta(days=settings.borrowing_days),
            receipt_code=receipt_code("ISS"),
        )
        copy.status = CopyStatus.ISSUED
        db.add(loan)
        db.flush()
        req.loan_id = loan.id
        req.status = RequestStatus.APPROVED
        notify(
            db,
            req.student_id,
            "Book issued",
            f"Book {copy.accession_number} issued. Due {loan.due_at.date()}. Receipt {loan.receipt_code}",
            "/student/loans",
        )
        log_action(db, actor_id=librarian.id, action="approve_issue", entity_type="loan", entity_id=str(loan.id))

    elif req.request_type == RequestType.RETURN:
        loan = db.get(Loan, req.loan_id) if req.loan_id else None
        if not loan or loan.status not in (LoanStatus.ACTIVE, LoanStatus.OVERDUE):
            raise HTTPException(status_code=400, detail="Active loan not found for return")
        if loan.student_id != req.student_id:
            raise HTTPException(status_code=403, detail="Unauthorized return")

        now = utcnow()
        overdue_days = 0
        due = loan.due_at if loan.due_at.tzinfo else loan.due_at.replace(tzinfo=timezone.utc)
        if now > due:
            overdue_days = (now - due).days
            if overdue_days == 0:
                overdue_days = 1
            amount = overdue_days * settings.fine_per_day
            db.add(
                Fine(
                    student_id=loan.student_id,
                    loan_id=loan.id,
                    amount=amount,
                    days_overdue=overdue_days,
                    status=FineStatus.PENDING,
                    notes=f"Overdue {overdue_days} day(s) @ ₹{settings.fine_per_day}/day",
                )
            )

        loan.status = LoanStatus.RETURNED
        loan.returned_at = now
        copy.status = CopyStatus.AVAILABLE
        req.status = RequestStatus.APPROVED
        promote_reservation(db, copy)
        notify(
            db,
            req.student_id,
            "Book returned",
            f"Return confirmed for {copy.accession_number}."
            + (f" Fine of ₹{overdue_days * settings.fine_per_day} applied." if overdue_days else ""),
            "/student/loans",
        )
        log_action(db, actor_id=librarian.id, action="approve_return", entity_type="loan", entity_id=str(loan.id))

    elif req.request_type == RequestType.RENEWAL:
        loan = db.get(Loan, req.loan_id) if req.loan_id else None
        if not loan or loan.status not in (LoanStatus.ACTIVE, LoanStatus.OVERDUE):
            raise HTTPException(status_code=400, detail="Loan not found for renewal")
        waiting = (
            db.query(Reservation)
            .filter(
                Reservation.book_id == copy.book_id,
                Reservation.status.in_([ReservationStatus.WAITING, ReservationStatus.READY]),
            )
            .count()
        )
        if waiting > 0:
            raise HTTPException(status_code=400, detail="Cannot renew: reservation exists")
        if loan.renewed_count >= settings.max_renewals:
            raise HTTPException(status_code=400, detail="Renewal limit reached")
        loan.due_at = utcnow() + timedelta(days=settings.borrowing_days)
        loan.renewed_count += 1
        loan.status = LoanStatus.ACTIVE
        req.status = RequestStatus.APPROVED
        notify(db, req.student_id, "Loan renewed", f"New due date: {loan.due_at.date()}", "/student/loans")
        log_action(db, actor_id=librarian.id, action="approve_renewal", entity_type="loan", entity_id=str(loan.id))

    db.commit()
    db.refresh(req)
    return req


def direct_circulate(
    db: Session,
    librarian: User,
    student_id: int,
    action: RequestType,
    copy_uid: str | None = None,
    accession_number: str | None = None,
) -> Loan:
    student = db.get(User, student_id)
    if not student or student.role.value != "student":
        raise HTTPException(status_code=404, detail="Student not found")
    req = create_request(db, student, action, copy_uid, accession_number, notes="Librarian-assisted")
    approved = approve_request(db, librarian, req.id, True, notes="Direct circulation")
    if not approved.loan_id:
        raise HTTPException(status_code=400, detail="Circulation failed")
    loan = db.get(Loan, approved.loan_id)
    return loan


def promote_reservation(db: Session, copy: BookCopy) -> None:
    settings = get_or_create_settings(db)
    reservation = (
        db.query(Reservation)
        .filter(Reservation.book_id == copy.book_id, Reservation.status == ReservationStatus.WAITING)
        .order_by(Reservation.queue_position.asc(), Reservation.created_at.asc())
        .first()
    )
    if not reservation:
        return
    reservation.status = ReservationStatus.READY
    reservation.ready_copy_id = copy.id
    reservation.ready_until = utcnow() + timedelta(hours=settings.reservation_window_hours)
    copy.status = CopyStatus.RESERVED
    notify(
        db,
        reservation.student_id,
        "Reserved book ready",
        f"Your reserved title is ready for collection until {reservation.ready_until}.",
        "/student/reservations",
    )


def create_reservation(db: Session, student: User, book_id: int) -> Reservation:
    from app.models import Book

    book = db.get(Book, book_id)
    if not book or book.is_archived:
        raise HTTPException(status_code=404, detail="Book not found")

    available = (
        db.query(BookCopy)
        .filter(BookCopy.book_id == book_id, BookCopy.status == CopyStatus.AVAILABLE)
        .count()
    )
    if available > 0:
        raise HTTPException(status_code=400, detail="Copies are available — borrow instead of reserving")

    existing = (
        db.query(Reservation)
        .filter(
            Reservation.book_id == book_id,
            Reservation.student_id == student.id,
            Reservation.status.in_([ReservationStatus.WAITING, ReservationStatus.READY]),
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="You already have an active reservation for this title")

    active_loan = (
        db.query(Loan)
        .join(BookCopy)
        .filter(
            Loan.student_id == student.id,
            BookCopy.book_id == book_id,
            Loan.status.in_([LoanStatus.ACTIVE, LoanStatus.OVERDUE]),
        )
        .first()
    )
    if active_loan:
        raise HTTPException(status_code=400, detail="You already have this title on loan")

    position = (
        db.query(Reservation)
        .filter(Reservation.book_id == book_id, Reservation.status == ReservationStatus.WAITING)
        .count()
        + 1
    )
    reservation = Reservation(
        book_id=book_id,
        student_id=student.id,
        status=ReservationStatus.WAITING,
        queue_position=position,
    )
    db.add(reservation)
    log_action(db, actor_id=student.id, action="create_reservation", entity_type="reservation", entity_id=str(book_id))
    db.commit()
    db.refresh(reservation)
    return reservation
