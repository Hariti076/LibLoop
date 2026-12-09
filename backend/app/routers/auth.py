from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import User, UserRole
from app.schemas import LoginRequest, StudentRegister, Token, UserOut
from app.security import create_access_token, hash_password, verify_password
from app.services.audit import log_action
from app.services.qr import generate_library_id

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut)
def register_student(payload: StudentRegister, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.query(User).filter(User.roll_number == payload.roll_number).first():
        raise HTTPException(status_code=400, detail="Roll number already registered")
    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role=UserRole.STUDENT,
        roll_number=payload.roll_number,
        department=payload.department,
        phone=payload.phone,
        library_id=generate_library_id("student"),
    )
    db.add(user)
    log_action(db, actor_id=None, action="student_register", entity_type="user", details=user.email)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=Token)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")
    token = create_access_token(user.id, user.role)
    log_action(db, actor_id=user.id, action="login", entity_type="user", entity_id=str(user.id))
    db.commit()
    return Token(access_token=token)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user
