from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_librarian
from app.models import User, UserRole
from app.schemas import StudentCreate, StudentUpdate, UserOut
from app.security import hash_password
from app.services.audit import log_action
from app.services.qr import generate_library_id, make_qr_image
from fastapi.responses import Response

router = APIRouter(prefix="/students", tags=["students"])


@router.get("", response_model=list[UserOut])
def list_students(db: Session = Depends(get_db), _: User = Depends(require_librarian)):
    return db.query(User).filter(User.role == UserRole.STUDENT).order_by(User.full_name).all()


@router.post("", response_model=UserOut)
def create_student(payload: StudentCreate, db: Session = Depends(get_db), user: User = Depends(require_librarian)):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail="Email already exists")
    if db.query(User).filter(User.roll_number == payload.roll_number).first():
        raise HTTPException(status_code=400, detail="Roll number already exists")
    student = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role=UserRole.STUDENT,
        roll_number=payload.roll_number,
        department=payload.department,
        phone=payload.phone,
        library_id=generate_library_id("student"),
    )
    db.add(student)
    log_action(db, actor_id=user.id, action="create_student", entity_type="user", details=student.email)
    db.commit()
    db.refresh(student)
    return student


@router.patch("/{student_id}", response_model=UserOut)
def update_student(
    student_id: int,
    payload: StudentUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_librarian),
):
    student = db.get(User, student_id)
    if not student or student.role != UserRole.STUDENT:
        raise HTTPException(status_code=404, detail="Student not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(student, k, v)
    log_action(db, actor_id=user.id, action="update_student", entity_type="user", entity_id=str(student.id))
    db.commit()
    db.refresh(student)
    return student


@router.get("/{student_id}/id-qr.png")
def student_id_qr(student_id: int, db: Session = Depends(get_db), user: User = Depends(require_librarian)):
    student = db.get(User, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Not found")
    png = make_qr_image(student.library_id)
    return Response(content=png, media_type="image/png")
