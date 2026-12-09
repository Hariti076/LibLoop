import enum
from datetime import datetime, timezone

import enum as pyenum

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def stre(enum_cls: type[pyenum.Enum]):
    return Enum(enum_cls, values_callable=lambda x: [e.value for e in x], native_enum=False)


class UserRole(str, enum.Enum):
    LIBRARIAN = "librarian"
    STUDENT = "student"


class CopyStatus(str, enum.Enum):
    AVAILABLE = "available"
    ISSUED = "issued"
    RESERVED = "reserved"
    ARCHIVED = "archived"
    MAINTENANCE = "maintenance"


class RequestType(str, enum.Enum):
    ISSUE = "issue"
    RETURN = "return"
    RENEWAL = "renewal"


class RequestStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    CANCELLED = "cancelled"


class LoanStatus(str, enum.Enum):
    ACTIVE = "active"
    RETURNED = "returned"
    OVERDUE = "overdue"


class ReservationStatus(str, enum.Enum):
    WAITING = "waiting"
    READY = "ready"
    FULFILLED = "fulfilled"
    CANCELLED = "cancelled"
    EXPIRED = "expired"


class FineStatus(str, enum.Enum):
    PENDING = "pending"
    PAID = "paid"
    WAIVED = "waived"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(255))
    role: Mapped[UserRole] = mapped_column(stre(UserRole), index=True)
    roll_number: Mapped[str | None] = mapped_column(String(64), unique=True, nullable=True)
    department: Mapped[str | None] = mapped_column(String(128), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    library_id: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    loans = relationship("Loan", back_populates="student", foreign_keys="Loan.student_id")
    requests = relationship("CirculationRequest", back_populates="student", foreign_keys="CirculationRequest.student_id")
    reservations = relationship("Reservation", back_populates="student")
    notifications = relationship("Notification", back_populates="user")
    fines = relationship("Fine", back_populates="student")


class Book(Base):
    __tablename__ = "books"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(512), index=True)
    author: Mapped[str] = mapped_column(String(255), index=True)
    isbn: Mapped[str | None] = mapped_column(String(32), index=True, nullable=True)
    category: Mapped[str] = mapped_column(String(128), index=True)
    department: Mapped[str] = mapped_column(String(128), index=True)
    publisher: Mapped[str | None] = mapped_column(String(255), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_color: Mapped[str] = mapped_column(String(16), default="#123D32")
    is_archived: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    copies = relationship("BookCopy", back_populates="book")
    reservations = relationship("Reservation", back_populates="book")


class BookCopy(Base):
    __tablename__ = "book_copies"
    __table_args__ = (UniqueConstraint("accession_number", name="uq_accession"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    book_id: Mapped[int] = mapped_column(ForeignKey("books.id"), index=True)
    copy_uid: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    accession_number: Mapped[str] = mapped_column(String(64), index=True)
    floor: Mapped[str] = mapped_column(String(32), default="1")
    rack: Mapped[str] = mapped_column(String(32), default="A")
    shelf: Mapped[str] = mapped_column(String(32), default="1")
    status: Mapped[CopyStatus] = mapped_column(stre(CopyStatus), default=CopyStatus.AVAILABLE, index=True)
    condition: Mapped[str] = mapped_column(String(64), default="Good")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    book = relationship("Book", back_populates="copies")
    loans = relationship("Loan", back_populates="copy")
    requests = relationship("CirculationRequest", back_populates="copy")


class CirculationRequest(Base):
    __tablename__ = "circulation_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    copy_id: Mapped[int] = mapped_column(ForeignKey("book_copies.id"), index=True)
    request_type: Mapped[RequestType] = mapped_column(stre(RequestType), index=True)
    status: Mapped[RequestStatus] = mapped_column(stre(RequestStatus), default=RequestStatus.PENDING, index=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    loan_id: Mapped[int | None] = mapped_column(ForeignKey("loans.id"), nullable=True)
    reviewed_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    student = relationship("User", back_populates="requests", foreign_keys=[student_id])
    copy = relationship("BookCopy", back_populates="requests")
    reviewer = relationship("User", foreign_keys=[reviewed_by])


class Loan(Base):
    __tablename__ = "loans"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    copy_id: Mapped[int] = mapped_column(ForeignKey("book_copies.id"), index=True)
    issued_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    status: Mapped[LoanStatus] = mapped_column(stre(LoanStatus), default=LoanStatus.ACTIVE, index=True)
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    due_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    returned_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    renewed_count: Mapped[int] = mapped_column(Integer, default=0)
    receipt_code: Mapped[str] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    student = relationship("User", back_populates="loans", foreign_keys=[student_id])
    copy = relationship("BookCopy", back_populates="loans")
    issuer = relationship("User", foreign_keys=[issued_by])
    fines = relationship("Fine", back_populates="loan")


class Reservation(Base):
    __tablename__ = "reservations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    book_id: Mapped[int] = mapped_column(ForeignKey("books.id"), index=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    status: Mapped[ReservationStatus] = mapped_column(
        stre(ReservationStatus), default=ReservationStatus.WAITING, index=True
    )
    queue_position: Mapped[int] = mapped_column(Integer, default=1)
    ready_copy_id: Mapped[int | None] = mapped_column(ForeignKey("book_copies.id"), nullable=True)
    ready_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    book = relationship("Book", back_populates="reservations")
    student = relationship("User", back_populates="reservations")
    ready_copy = relationship("BookCopy")


class Fine(Base):
    __tablename__ = "fines"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    loan_id: Mapped[int] = mapped_column(ForeignKey("loans.id"), index=True)
    amount: Mapped[float] = mapped_column(Float, default=0.0)
    days_overdue: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[FineStatus] = mapped_column(stre(FineStatus), default=FineStatus.PENDING, index=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    student = relationship("User", back_populates="fines")
    loan = relationship("Loan", back_populates="fines")


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(255))
    message: Mapped[str] = mapped_column(Text)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    link: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="notifications")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    actor_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(128), index=True)
    entity_type: Mapped[str] = mapped_column(String(64), index=True)
    entity_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    details: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)


class LibrarySettings(Base):
    __tablename__ = "library_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    max_active_loans: Mapped[int] = mapped_column(Integer, default=3)
    borrowing_days: Mapped[int] = mapped_column(Integer, default=14)
    fine_per_day: Mapped[float] = mapped_column(Float, default=2.0)
    reservation_window_hours: Mapped[int] = mapped_column(Integer, default=48)
    max_renewals: Mapped[int] = mapped_column(Integer, default=1)
    library_name: Mapped[str] = mapped_column(String(255), default="PVPSIT Central Library")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
