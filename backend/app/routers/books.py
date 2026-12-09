from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_librarian
from app.models import Book, BookCopy, CopyStatus, User
from app.schemas import BookCreate, BookOut, BookUpdate, BookWithCopies, CopyOut
from app.services.audit import log_action
from app.services.qr import qr_payload_for_copy

router = APIRouter(prefix="/books", tags=["books"])


def book_out(book: Book, db: Session) -> BookOut:
    copies = db.query(BookCopy).filter(BookCopy.book_id == book.id).all()
    available = sum(1 for c in copies if c.status == CopyStatus.AVAILABLE)
    return BookOut(
        id=book.id,
        title=book.title,
        author=book.author,
        isbn=book.isbn,
        category=book.category,
        department=book.department,
        publisher=book.publisher,
        description=book.description,
        cover_color=book.cover_color,
        is_archived=book.is_archived,
        available_copies=available,
        total_copies=len(copies),
        created_at=book.created_at,
    )


@router.get("", response_model=list[BookOut])
def list_books(
    q: str | None = None,
    category: str | None = None,
    department: str | None = None,
    available_only: bool = False,
    include_archived: bool = False,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Book)
    if not include_archived:
        query = query.filter(Book.is_archived == False)  # noqa: E712
    if q:
        like = f"%{q}%"
        query = query.filter(or_(Book.title.ilike(like), Book.author.ilike(like), Book.isbn.ilike(like)))
    if category:
        query = query.filter(Book.category == category)
    if department:
        query = query.filter(Book.department == department)
    books = query.order_by(Book.title).all()
    result = [book_out(b, db) for b in books]
    if available_only:
        result = [b for b in result if b.available_copies > 0]
    return result


@router.get("/{book_id}", response_model=BookWithCopies)
def get_book(book_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    book = db.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    base = book_out(book, db)
    copies = []
    for c in book.copies:
        copies.append(
            CopyOut(
                id=c.id,
                book_id=c.book_id,
                copy_uid=c.copy_uid,
                accession_number=c.accession_number,
                floor=c.floor,
                rack=c.rack,
                shelf=c.shelf,
                status=c.status,
                condition=c.condition,
                book_title=book.title,
                book_author=book.author,
                qr_payload=qr_payload_for_copy(c.copy_uid),
                created_at=c.created_at,
            )
        )
    return BookWithCopies(**base.model_dump(), copies=copies)


@router.post("", response_model=BookOut)
def create_book(payload: BookCreate, db: Session = Depends(get_db), user: User = Depends(require_librarian)):
    data = payload.model_dump()
    data["cover_color"] = data.get("cover_color") or "#123D32"
    book = Book(**data)
    db.add(book)
    log_action(db, actor_id=user.id, action="create_book", entity_type="book", details=book.title)
    db.commit()
    db.refresh(book)
    return book_out(book, db)


@router.patch("/{book_id}", response_model=BookOut)
def update_book(
    book_id: int,
    payload: BookUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_librarian),
):
    book = db.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(book, k, v)
    log_action(db, actor_id=user.id, action="update_book", entity_type="book", entity_id=str(book.id))
    db.commit()
    db.refresh(book)
    return book_out(book, db)
