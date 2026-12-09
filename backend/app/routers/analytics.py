import csv
import io
from collections import Counter, defaultdict
from datetime import timedelta

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import require_librarian
from app.models import (
    AuditLog,
    Book,
    BookCopy,
    CirculationRequest,
    CopyStatus,
    Fine,
    FineStatus,
    Loan,
    LoanStatus,
    RequestStatus,
    User,
    UserRole,
)
from app.schemas import AnalyticsOut, AuditLogOut, OverviewStats, SettingsOut, SettingsUpdate
from app.services.circulation import sync_overdue, utcnow
from app.services.settings_svc import get_or_create_settings
from app.routers.circulation import loan_out

router = APIRouter(tags=["analytics"])


@router.get("/overview", response_model=OverviewStats)
def overview(db: Session = Depends(get_db), _: User = Depends(require_librarian)):
    sync_overdue(db)
    db.commit()
    total_copies = db.query(BookCopy).filter(BookCopy.status != CopyStatus.ARCHIVED).count()
    available = db.query(BookCopy).filter(BookCopy.status == CopyStatus.AVAILABLE).count()
    issued = db.query(BookCopy).filter(BookCopy.status == CopyStatus.ISSUED).count()
    overdue = db.query(Loan).filter(Loan.status == LoanStatus.OVERDUE).count()
    pending = db.query(CirculationRequest).filter(CirculationRequest.status == RequestStatus.PENDING).count()
    active_students = db.query(User).filter(User.role == UserRole.STUDENT, User.is_active == True).count()  # noqa: E712
    outstanding = (
        db.query(Fine).filter(Fine.status == FineStatus.PENDING).with_entities(Fine.amount).all()
    )
    outstanding_sum = sum(a[0] for a in outstanding)
    recent = (
        db.query(Loan)
        .options(joinedload(Loan.student), joinedload(Loan.copy).joinedload(BookCopy.book))
        .order_by(Loan.issued_at.desc())
        .limit(8)
        .all()
    )
    now = utcnow()
    weekly = []
    for i in range(6, -1, -1):
        day = (now - timedelta(days=i)).date()
        issues = sum(1 for l in db.query(Loan).all() if l.issued_at and l.issued_at.date() == day)
        returns = sum(
            1 for l in db.query(Loan).all() if l.returned_at and l.returned_at.date() == day
        )
        weekly.append({"date": day.isoformat(), "issues": issues, "returns": returns})

    return OverviewStats(
        total_copies=total_copies,
        available_copies=available,
        issued_copies=issued,
        overdue_books=overdue,
        pending_requests=pending,
        active_students=active_students,
        outstanding_fines=outstanding_sum,
        total_books=db.query(Book).filter(Book.is_archived == False).count(),  # noqa: E712
        recent_transactions=[loan_out(l) for l in recent],
        weekly_circulation=weekly,
    )


@router.get("/analytics", response_model=AnalyticsOut)
def analytics(db: Session = Depends(get_db), _: User = Depends(require_librarian)):
    sync_overdue(db)
    db.commit()
    now = utcnow()
    loans = db.query(Loan).options(joinedload(Loan.copy).joinedload(BookCopy.book), joinedload(Loan.student)).all()

    daily = []
    for i in range(13, -1, -1):
        day = (now - timedelta(days=i)).date()
        issues = sum(1 for l in loans if l.issued_at and l.issued_at.date() == day)
        returns = sum(1 for l in loans if l.returned_at and l.returned_at.date() == day)
        daily.append({"date": day.isoformat(), "issues": issues, "returns": returns})

    weekly = []
    for i in range(6, -1, -1):
        day = (now - timedelta(days=i)).date()
        weekly.append(
            {
                "date": day.isoformat(),
                "issues": sum(1 for l in loans if l.issued_at and l.issued_at.date() == day),
                "returns": sum(1 for l in loans if l.returned_at and l.returned_at.date() == day),
            }
        )

    title_counts = Counter()
    category_counts = Counter()
    dept_counts = Counter()
    for l in loans:
        if l.copy and l.copy.book:
            title_counts[l.copy.book.title] += 1
            category_counts[l.copy.book.category] += 1
        if l.student and l.student.department:
            dept_counts[l.student.department] += 1

    overdue_loans = [l for l in loans if l.status == LoanStatus.OVERDUE]
    overdue_buckets = {"1-3": 0, "4-7": 0, "8-14": 0, "15+": 0}
    for l in overdue_loans:
        due = l.due_at
        days = (now.date() - due.date()).days
        if days <= 3:
            overdue_buckets["1-3"] += 1
        elif days <= 7:
            overdue_buckets["4-7"] += 1
        elif days <= 14:
            overdue_buckets["8-14"] += 1
        else:
            overdue_buckets["15+"] += 1

    copies = db.query(BookCopy).filter(BookCopy.status != CopyStatus.ARCHIVED).all()
    status_counts = Counter(c.status.value for c in copies)
    fines = db.query(Fine).all()
    fine_summary = {
        "pending_amount": sum(f.amount for f in fines if f.status == FineStatus.PENDING),
        "paid_amount": sum(f.amount for f in fines if f.status == FineStatus.PAID),
        "waived_amount": sum(f.amount for f in fines if f.status == FineStatus.WAIVED),
        "count": len(fines),
    }

    return AnalyticsOut(
        daily_circulation=daily,
        weekly_circulation=weekly,
        issue_vs_return={
            "issues": len(loans),
            "returns": sum(1 for l in loans if l.returned_at),
        },
        most_borrowed=[{"title": t, "count": c} for t, c in title_counts.most_common(10)],
        category_popularity=[{"category": k, "count": v} for k, v in category_counts.most_common()],
        department_borrowing=[{"department": k, "count": v} for k, v in dept_counts.most_common()],
        overdue_distribution=[{"bucket": k, "count": v} for k, v in overdue_buckets.items()],
        inventory_utilization={
            "total": len(copies),
            "by_status": dict(status_counts),
            "utilization_pct": round((status_counts.get("issued", 0) / max(len(copies), 1)) * 100, 1),
        },
        fine_summary=fine_summary,
    )


@router.get("/audit-logs", response_model=list[AuditLogOut])
def audit_logs(db: Session = Depends(get_db), _: User = Depends(require_librarian)):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(200).all()
    result = []
    for log in logs:
        actor = db.get(User, log.actor_id) if log.actor_id else None
        result.append(
            AuditLogOut(
                id=log.id,
                actor_id=log.actor_id,
                actor_name=actor.full_name if actor else None,
                action=log.action,
                entity_type=log.entity_type,
                entity_id=log.entity_id,
                details=log.details,
                created_at=log.created_at,
            )
        )
    return result


@router.get("/settings", response_model=SettingsOut)
def get_settings(db: Session = Depends(get_db), _: User = Depends(require_librarian)):
    return get_or_create_settings(db)


@router.patch("/settings", response_model=SettingsOut)
def update_settings(payload: SettingsUpdate, db: Session = Depends(get_db), user: User = Depends(require_librarian)):
    settings = get_or_create_settings(db)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(settings, k, v)
    db.commit()
    db.refresh(settings)
    return settings


@router.get("/export/transactions.csv")
def export_transactions(db: Session = Depends(get_db), _: User = Depends(require_librarian)):
    loans = (
        db.query(Loan)
        .options(joinedload(Loan.student), joinedload(Loan.copy).joinedload(BookCopy.book))
        .all()
    )
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["receipt", "student", "roll", "title", "accession", "status", "issued_at", "due_at", "returned_at"])
    for l in loans:
        w.writerow([
            l.receipt_code,
            l.student.full_name if l.student else "",
            l.student.roll_number if l.student else "",
            l.copy.book.title if l.copy and l.copy.book else "",
            l.copy.accession_number if l.copy else "",
            l.status.value,
            l.issued_at.isoformat() if l.issued_at else "",
            l.due_at.isoformat() if l.due_at else "",
            l.returned_at.isoformat() if l.returned_at else "",
        ])
    return Response(content=buf.getvalue(), media_type="text/csv", headers={"Content-Disposition": 'attachment; filename="transactions.csv"'})
