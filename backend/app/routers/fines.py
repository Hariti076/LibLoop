from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import get_current_user, require_librarian
from app.models import Fine, FineStatus, Loan, User
from app.schemas import FineOut, FineUpdate
from app.services.audit import log_action
from app.services.circulation import utcnow

router = APIRouter(prefix="/fines", tags=["fines"])


def to_out(f: Fine) -> FineOut:
    title = None
    if f.loan and f.loan.copy and f.loan.copy.book:
        title = f.loan.copy.book.title
    return FineOut(
        id=f.id,
        student_id=f.student_id,
        student_name=f.student.full_name if f.student else None,
        loan_id=f.loan_id,
        book_title=title,
        amount=f.amount,
        days_overdue=f.days_overdue,
        status=f.status,
        notes=f.notes,
        created_at=f.created_at,
        paid_at=f.paid_at,
    )


@router.get("", response_model=list[FineOut])
def list_fines(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    from app.models import BookCopy

    query = (
        db.query(Fine)
        .options(
            joinedload(Fine.student),
            joinedload(Fine.loan).joinedload(Loan.copy).joinedload(BookCopy.book),
        )
    )
    if user.role.value == "student":
        query = query.filter(Fine.student_id == user.id)
    return [to_out(f) for f in query.order_by(Fine.created_at.desc()).all()]


@router.patch("/{fine_id}", response_model=FineOut)
def update_fine(
    fine_id: int,
    payload: FineUpdate,
    db: Session = Depends(get_db),
    librarian: User = Depends(require_librarian),
):
    from app.models import BookCopy

    fine = db.get(Fine, fine_id)
    if not fine:
        raise HTTPException(status_code=404, detail="Fine not found")
    fine.status = payload.status
    if payload.notes is not None:
        fine.notes = payload.notes
    if payload.status in (FineStatus.PAID, FineStatus.WAIVED):
        fine.paid_at = utcnow()
    log_action(db, actor_id=librarian.id, action=f"fine_{payload.status.value}", entity_type="fine", entity_id=str(fine.id))
    db.commit()
    fine = (
        db.query(Fine)
        .options(
            joinedload(Fine.student),
            joinedload(Fine.loan).joinedload(Loan.copy).joinedload(BookCopy.book),
        )
        .filter(Fine.id == fine_id)
        .first()
    )
    return to_out(fine)
