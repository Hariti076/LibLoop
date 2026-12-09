from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Book, BookCopy, CopyStatus
from app.routers.books import book_out
from app.schemas import BookOut

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/books", response_model=list[BookOut])
def public_books(
    q: str | None = None,
    category: str | None = None,
    limit: int = Query(24, ge=1, le=60),
    db: Session = Depends(get_db),
):
    query = db.query(Book).filter(Book.is_archived == False)  # noqa: E712
    if q:
        like = f"%{q}%"
        query = query.filter(or_(Book.title.ilike(like), Book.author.ilike(like), Book.category.ilike(like)))
    if category:
        query = query.filter(Book.category == category)
    books = query.order_by(Book.title).limit(limit).all()
    return [book_out(b, db) for b in books]


@router.get("/categories")
def public_categories(db: Session = Depends(get_db)):
    rows = (
        db.query(Book.category, func.count(Book.id))
        .filter(Book.is_archived == False)  # noqa: E712
        .group_by(Book.category)
        .order_by(func.count(Book.id).desc())
        .all()
    )
    return [{"category": c, "count": n} for c, n in rows]


@router.get("/stats")
def public_stats(db: Session = Depends(get_db)):
    total_books = db.query(Book).filter(Book.is_archived == False).count()  # noqa: E712
    total_copies = db.query(BookCopy).filter(BookCopy.status != CopyStatus.ARCHIVED).count()
    available = db.query(BookCopy).filter(BookCopy.status == CopyStatus.AVAILABLE).count()
    return {
        "titles": total_books,
        "copies": total_copies,
        "available": available,
    }
