from datetime import timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import get_current_user, require_librarian, require_student
from app.models import BookCopy, CirculationRequest, Loan, LoanStatus, RequestStatus, User
from app.schemas import (
    CirculationRequestCreate,
    CirculationRequestOut,
    DirectCirculation,
    LoanOut,
    RequestReview,
)
from app.services.circulation import approve_request, create_request, direct_circulate, sync_overdue, utcnow

router = APIRouter(prefix="/circulation", tags=["circulation"])


def request_out(req: CirculationRequest) -> CirculationRequestOut:
    copy = req.copy
    return CirculationRequestOut(
        id=req.id,
        student_id=req.student_id,
        student_name=req.student.full_name if req.student else None,
        student_roll=req.student.roll_number if req.student else None,
        copy_id=req.copy_id,
        copy_uid=copy.copy_uid if copy else None,
        accession_number=copy.accession_number if copy else None,
        book_title=copy.book.title if copy and copy.book else None,
        request_type=req.request_type,
        status=req.status,
        notes=req.notes,
        loan_id=req.loan_id,
        created_at=req.created_at,
        reviewed_at=req.reviewed_at,
    )


def loan_out(loan: Loan) -> LoanOut:
    now = utcnow()
    due = loan.due_at if loan.due_at.tzinfo else loan.due_at.replace(tzinfo=timezone.utc)
    is_overdue = loan.status in (LoanStatus.ACTIVE, LoanStatus.OVERDUE) and now > due
    days_remaining = None
    if loan.status in (LoanStatus.ACTIVE, LoanStatus.OVERDUE):
        days_remaining = (due.date() - now.date()).days
    copy = loan.copy
    return LoanOut(
        id=loan.id,
        student_id=loan.student_id,
        student_name=loan.student.full_name if loan.student else None,
        copy_id=loan.copy_id,
        copy_uid=copy.copy_uid if copy else None,
        accession_number=copy.accession_number if copy else None,
        book_title=copy.book.title if copy and copy.book else None,
        book_author=copy.book.author if copy and copy.book else None,
        status=LoanStatus.OVERDUE if is_overdue and loan.status == LoanStatus.ACTIVE else loan.status,
        issued_at=loan.issued_at,
        due_at=loan.due_at,
        returned_at=loan.returned_at,
        renewed_count=loan.renewed_count,
        receipt_code=loan.receipt_code,
        days_remaining=days_remaining,
        is_overdue=is_overdue,
    )


@router.post("/requests", response_model=CirculationRequestOut)
def submit_request(
    payload: CirculationRequestCreate,
    db: Session = Depends(get_db),
    student: User = Depends(require_student),
):
    if not payload.copy_uid and not payload.accession_number:
        raise HTTPException(status_code=400, detail="Provide copy_uid or accession_number")
    req = create_request(
        db,
        student,
        payload.request_type,
        payload.copy_uid,
        payload.accession_number,
        payload.notes,
    )
    req = (
        db.query(CirculationRequest)
        .options(
            joinedload(CirculationRequest.student),
            joinedload(CirculationRequest.copy).joinedload(BookCopy.book),
        )
        .filter(CirculationRequest.id == req.id)
        .first()
    )
    return request_out(req)


@router.get("/requests", response_model=list[CirculationRequestOut])
def list_requests(
    status: RequestStatus | None = None,
    mine: bool = False,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    sync_overdue(db)
    db.commit()
    query = db.query(CirculationRequest).options(
        joinedload(CirculationRequest.student),
        joinedload(CirculationRequest.copy).joinedload(BookCopy.book),
    )
    if user.role.value == "student" or mine:
        query = query.filter(CirculationRequest.student_id == user.id)
    if status:
        query = query.filter(CirculationRequest.status == status)
    return [request_out(r) for r in query.order_by(CirculationRequest.created_at.desc()).all()]


@router.post("/requests/{request_id}/review", response_model=CirculationRequestOut)
def review_request(
    request_id: int,
    payload: RequestReview,
    db: Session = Depends(get_db),
    librarian: User = Depends(require_librarian),
):
    req = approve_request(db, librarian, request_id, payload.approve, payload.notes)
    req = (
        db.query(CirculationRequest)
        .options(
            joinedload(CirculationRequest.student),
            joinedload(CirculationRequest.copy).joinedload(BookCopy.book),
        )
        .filter(CirculationRequest.id == req.id)
        .first()
    )
    return request_out(req)


@router.post("/direct", response_model=LoanOut)
def direct(payload: DirectCirculation, db: Session = Depends(get_db), librarian: User = Depends(require_librarian)):
    loan = direct_circulate(
        db,
        librarian,
        payload.student_id,
        payload.action,
        payload.copy_uid,
        payload.accession_number,
    )
    loan = (
        db.query(Loan)
        .options(joinedload(Loan.student), joinedload(Loan.copy).joinedload(BookCopy.book))
        .filter(Loan.id == loan.id)
        .first()
    )
    return loan_out(loan)


@router.get("/loans", response_model=list[LoanOut])
def list_loans(
    active_only: bool = False,
    mine: bool = False,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    sync_overdue(db)
    db.commit()
    query = db.query(Loan).options(joinedload(Loan.student), joinedload(Loan.copy).joinedload(BookCopy.book))
    if user.role.value == "student" or mine:
        query = query.filter(Loan.student_id == user.id)
    if active_only:
        query = query.filter(Loan.status.in_([LoanStatus.ACTIVE, LoanStatus.OVERDUE]))
    return [loan_out(l) for l in query.order_by(Loan.issued_at.desc()).all()]
