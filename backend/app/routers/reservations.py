from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import get_current_user, require_student
from app.models import Reservation, ReservationStatus, User
from app.schemas import ReservationCreate, ReservationOut
from app.services.audit import log_action
from app.services.circulation import create_reservation

router = APIRouter(prefix="/reservations", tags=["reservations"])


def to_out(r: Reservation) -> ReservationOut:
    return ReservationOut(
        id=r.id,
        book_id=r.book_id,
        book_title=r.book.title if r.book else None,
        student_id=r.student_id,
        student_name=r.student.full_name if r.student else None,
        status=r.status,
        queue_position=r.queue_position,
        ready_copy_id=r.ready_copy_id,
        ready_until=r.ready_until,
        created_at=r.created_at,
    )


@router.get("", response_model=list[ReservationOut])
def list_reservations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = db.query(Reservation).options(joinedload(Reservation.book), joinedload(Reservation.student))
    if user.role.value == "student":
        query = query.filter(Reservation.student_id == user.id)
    return [to_out(r) for r in query.order_by(Reservation.created_at.desc()).all()]


@router.post("", response_model=ReservationOut)
def reserve(payload: ReservationCreate, db: Session = Depends(get_db), student: User = Depends(require_student)):
    r = create_reservation(db, student, payload.book_id)
    r = (
        db.query(Reservation)
        .options(joinedload(Reservation.book), joinedload(Reservation.student))
        .filter(Reservation.id == r.id)
        .first()
    )
    return to_out(r)


@router.post("/{reservation_id}/cancel", response_model=ReservationOut)
def cancel(reservation_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    r = db.get(Reservation, reservation_id)
    if not r:
        raise HTTPException(status_code=404, detail="Reservation not found")
    if user.role.value == "student" and r.student_id != user.id:
        raise HTTPException(status_code=403, detail="Not allowed")
    if r.status not in (ReservationStatus.WAITING, ReservationStatus.READY):
        raise HTTPException(status_code=400, detail="Cannot cancel this reservation")
    r.status = ReservationStatus.CANCELLED
    log_action(db, actor_id=user.id, action="cancel_reservation", entity_type="reservation", entity_id=str(r.id))
    db.commit()
    r = (
        db.query(Reservation)
        .options(joinedload(Reservation.book), joinedload(Reservation.student))
        .filter(Reservation.id == reservation_id)
        .first()
    )
    return to_out(r)
