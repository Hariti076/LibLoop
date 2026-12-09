from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Notification, User
from app.schemas import Message, NotificationOut
from app.services.qr import make_qr_image
from fastapi.responses import Response

router = APIRouter(tags=["notifications"])


@router.get("/notifications", response_model=list[NotificationOut])
def list_notifications(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Notification)
        .filter(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc())
        .limit(50)
        .all()
    )


@router.post("/notifications/{notification_id}/read", response_model=NotificationOut)
def mark_read(notification_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    n = db.get(Notification, notification_id)
    if not n or n.user_id != user.id:
        raise HTTPException(status_code=404, detail="Not found")
    n.is_read = True
    db.commit()
    db.refresh(n)
    return n


@router.post("/notifications/read-all", response_model=Message)
def mark_all_read(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read == False).update(  # noqa: E712
        {"is_read": True}
    )
    db.commit()
    return Message(message="All notifications marked as read")


@router.get("/me/library-id-qr.png")
def my_library_id_qr(user: User = Depends(get_current_user)):
    png = make_qr_image(user.library_id)
    return Response(
        content=png,
        media_type="image/png",
        headers={"Cache-Control": "no-store"},
    )


@router.get("/recommendations")
def recommendations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    from collections import Counter

    from app.models import Book, BookCopy, Loan

    loans = (
        db.query(Loan)
        .join(BookCopy)
        .join(Book)
        .filter(Loan.student_id == user.id)
        .all()
    )
    categories = Counter()
    borrowed_ids = set()
    for loan in loans:
        if loan.copy and loan.copy.book:
            categories[loan.copy.book.category] += 1
            borrowed_ids.add(loan.copy.book_id)
    top = [c for c, _ in categories.most_common(3)] or ["Computer Science", "Programming"]
    books = (
        db.query(Book)
        .filter(Book.category.in_(top), Book.is_archived == False)  # noqa: E712
        .limit(20)
        .all()
    )
    result = []
    for b in books:
        if b.id in borrowed_ids:
            continue
        available = sum(1 for c in b.copies if c.status.value == "available")
        result.append(
            {
                "id": b.id,
                "title": b.title,
                "author": b.author,
                "category": b.category,
                "department": b.department,
                "cover_color": b.cover_color,
                "available_copies": available,
                "reason": f"Based on your interest in {b.category}",
            }
        )
        if len(result) >= 6:
            break
    return result
