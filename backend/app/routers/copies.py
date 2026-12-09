import csv
import io
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import Response, StreamingResponse
from openpyxl import Workbook, load_workbook
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.deps import get_current_user, require_librarian
from app.models import Book, BookCopy, CopyStatus, User
from app.schemas import CopyCreate, CopyOut, CopyUpdate, ImportResult, Message
from app.services.audit import log_action
from app.services.qr import generate_copy_uid, make_qr_image, qr_payload_for_copy, save_qr_png

router = APIRouter(prefix="/copies", tags=["copies"])


def to_copy_out(c: BookCopy) -> CopyOut:
    return CopyOut(
        id=c.id,
        book_id=c.book_id,
        copy_uid=c.copy_uid,
        accession_number=c.accession_number,
        floor=c.floor,
        rack=c.rack,
        shelf=c.shelf,
        status=c.status,
        condition=c.condition,
        book_title=c.book.title if c.book else None,
        book_author=c.book.author if c.book else None,
        qr_payload=qr_payload_for_copy(c.copy_uid),
        created_at=c.created_at,
    )


@router.get("", response_model=list[CopyOut])
def list_copies(
    q: str | None = None,
    status: CopyStatus | None = None,
    book_id: int | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(BookCopy).options(joinedload(BookCopy.book))
    if status:
        query = query.filter(BookCopy.status == status)
    if book_id:
        query = query.filter(BookCopy.book_id == book_id)
    if q:
        like = f"%{q}%"
        query = query.filter(
            (BookCopy.accession_number.ilike(like))
            | (BookCopy.copy_uid.ilike(like))
        )
    return [to_copy_out(c) for c in query.order_by(BookCopy.id.desc()).all()]


@router.get("/lookup", response_model=CopyOut)
def lookup_copy(
    copy_uid: str | None = None,
    accession_number: str | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    from app.services.circulation import resolve_copy

    copy = resolve_copy(db, copy_uid, accession_number)
    copy = db.query(BookCopy).options(joinedload(BookCopy.book)).filter(BookCopy.id == copy.id).first()
    return to_copy_out(copy)


@router.post("", response_model=CopyOut)
def create_copy(payload: CopyCreate, db: Session = Depends(get_db), user: User = Depends(require_librarian)):
    book = db.get(Book, payload.book_id)
    if not book or book.is_archived:
        raise HTTPException(status_code=404, detail="Book not found")
    if db.query(BookCopy).filter(BookCopy.accession_number == payload.accession_number).first():
        raise HTTPException(status_code=400, detail="Accession number already exists")
    uid = generate_copy_uid()
    copy = BookCopy(
        book_id=payload.book_id,
        copy_uid=uid,
        accession_number=payload.accession_number,
        floor=payload.floor,
        rack=payload.rack,
        shelf=payload.shelf,
        condition=payload.condition,
        status=CopyStatus.AVAILABLE,
    )
    db.add(copy)
    save_qr_png(uid)
    log_action(db, actor_id=user.id, action="create_copy", entity_type="book_copy", details=uid)
    db.commit()
    db.refresh(copy)
    copy = db.query(BookCopy).options(joinedload(BookCopy.book)).filter(BookCopy.id == copy.id).first()
    return to_copy_out(copy)


@router.patch("/{copy_id}", response_model=CopyOut)
def update_copy(
    copy_id: int,
    payload: CopyUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_librarian),
):
    copy = db.get(BookCopy, copy_id)
    if not copy:
        raise HTTPException(status_code=404, detail="Copy not found")
    data = payload.model_dump(exclude_unset=True)
    if data.get("status") == CopyStatus.ARCHIVED:
        data["status"] = CopyStatus.ARCHIVED
    for k, v in data.items():
        setattr(copy, k, v)
    log_action(db, actor_id=user.id, action="update_copy", entity_type="book_copy", entity_id=str(copy.id))
    db.commit()
    copy = db.query(BookCopy).options(joinedload(BookCopy.book)).filter(BookCopy.id == copy_id).first()
    return to_copy_out(copy)


@router.get("/{copy_id}/qr.png")
def download_qr(copy_id: int, db: Session = Depends(get_db)):
    # Opaque copy QR — readable without auth so <img> tags and print sheets work
    copy = db.get(BookCopy, copy_id)
    if not copy:
        raise HTTPException(status_code=404, detail="Copy not found")
    png = make_qr_image(qr_payload_for_copy(copy.copy_uid))
    return Response(content=png, media_type="image/png", headers={"Content-Disposition": f'attachment; filename="{copy.copy_uid}.png"'})


@router.get("/{copy_id}/qr-reprint")
def reprint_qr(copy_id: int, db: Session = Depends(get_db), user: User = Depends(require_librarian)):
    copy = db.get(BookCopy, copy_id)
    if not copy:
        raise HTTPException(status_code=404, detail="Copy not found")
    save_qr_png(copy.copy_uid)
    log_action(db, actor_id=user.id, action="reprint_qr", entity_type="book_copy", entity_id=copy.copy_uid)
    db.commit()
    png = make_qr_image(qr_payload_for_copy(copy.copy_uid))
    return Response(content=png, media_type="image/png")


@router.get("/export/template.csv")
def import_template(_: User = Depends(require_librarian)):
    content = "title,author,isbn,category,department,publisher,description,accession_number,floor,rack,shelf,condition\n"
    content += "Sample Book,Sample Author,9780000000000,General,CSE,Publisher,Desc,ACC-NEW-001,1,A,1,Good\n"
    return Response(content=content, media_type="text/csv", headers={"Content-Disposition": 'attachment; filename="libloop_import_template.csv"'})


@router.get("/export/template.xlsx")
def import_template_xlsx(_: User = Depends(require_librarian)):
    wb = Workbook()
    ws = wb.active
    ws.title = "Inventory"
    headers = ["title", "author", "isbn", "category", "department", "publisher", "description", "accession_number", "floor", "rack", "shelf", "condition"]
    ws.append(headers)
    ws.append(["Sample Book", "Sample Author", "9780000000000", "General", "CSE", "Publisher", "Desc", "ACC-NEW-001", "1", "A", "1", "Good"])
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="libloop_import_template.xlsx"'},
    )


@router.post("/import", response_model=ImportResult)
async def import_inventory(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_librarian),
):
    raw = await file.read()
    rows: list[dict] = []
    name = (file.filename or "").lower()
    try:
        if name.endswith(".xlsx"):
            wb = load_workbook(io.BytesIO(raw))
            ws = wb.active
            headers = [str(c.value).strip().lower() if c.value else "" for c in next(ws.iter_rows(min_row=1, max_row=1))]
            for row in ws.iter_rows(min_row=2, values_only=True):
                if not any(row):
                    continue
                rows.append({headers[i]: (row[i] if i < len(row) else None) for i in range(len(headers))})
        else:
            text = raw.decode("utf-8-sig")
            reader = csv.DictReader(io.StringIO(text))
            rows = [{(k or "").strip().lower(): v for k, v in r.items()} for r in reader]
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {e}")

    created_books = created_copies = skipped = 0
    errors: list[str] = []
    seen_accessions: set[str] = set()
    for i, row in enumerate(rows, start=2):
        title = str(row.get("title") or "").strip()
        author = str(row.get("author") or "").strip()
        accession = str(row.get("accession_number") or "").strip()
        if not title or not author or not accession:
            errors.append(f"Row {i}: title, author, accession_number required")
            skipped += 1
            continue
        if accession in seen_accessions or db.query(BookCopy).filter(BookCopy.accession_number == accession).first():
            errors.append(f"Row {i}: duplicate accession {accession}")
            skipped += 1
            continue
        seen_accessions.add(accession)
        isbn = str(row.get("isbn") or "").strip() or None
        book = None
        if isbn:
            book = db.query(Book).filter(Book.isbn == isbn, Book.is_archived == False).first()  # noqa: E712
        if not book:
            book = (
                db.query(Book)
                .filter(Book.title == title, Book.author == author, Book.is_archived == False)  # noqa: E712
                .first()
            )
        if not book:
            book = Book(
                title=title,
                author=author,
                isbn=isbn,
                category=str(row.get("category") or "General"),
                department=str(row.get("department") or "General"),
                publisher=str(row.get("publisher") or "") or None,
                description=str(row.get("description") or "") or None,
            )
            db.add(book)
            db.flush()
            created_books += 1
        uid = generate_copy_uid()
        copy = BookCopy(
            book_id=book.id,
            copy_uid=uid,
            accession_number=accession,
            floor=str(row.get("floor") or "1"),
            rack=str(row.get("rack") or "A"),
            shelf=str(row.get("shelf") or "1"),
            condition=str(row.get("condition") or "Good"),
            status=CopyStatus.AVAILABLE,
        )
        db.add(copy)
        save_qr_png(uid)
        created_copies += 1

    log_action(
        db,
        actor_id=user.id,
        action="bulk_import",
        entity_type="inventory",
        details=f"books={created_books},copies={created_copies},skipped={skipped}",
    )
    db.commit()
    return ImportResult(
        total_rows=len(rows),
        created_books=created_books,
        created_copies=created_copies,
        skipped=skipped,
        errors=errors[:50],
    )


@router.get("/export/inventory.csv")
def export_inventory(db: Session = Depends(get_db), _: User = Depends(require_librarian)):
    copies = db.query(BookCopy).options(joinedload(BookCopy.book)).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["copy_uid", "accession_number", "title", "author", "isbn", "category", "department", "floor", "rack", "shelf", "status", "condition"])
    for c in copies:
        writer.writerow([
            c.copy_uid, c.accession_number, c.book.title, c.book.author, c.book.isbn,
            c.book.category, c.book.department, c.floor, c.rack, c.shelf, c.status.value, c.condition,
        ])
    return Response(content=buf.getvalue(), media_type="text/csv", headers={"Content-Disposition": 'attachment; filename="inventory.csv"'})
