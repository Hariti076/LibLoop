from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field

from app.models import (
    CopyStatus,
    FineStatus,
    LoanStatus,
    RequestStatus,
    RequestType,
    ReservationStatus,
    UserRole,
)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: int
    role: UserRole


class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    roll_number: str | None = None
    department: str | None = None
    phone: str | None = None


class StudentRegister(UserBase):
    password: str = Field(min_length=6)
    roll_number: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    role: UserRole
    roll_number: str | None
    department: str | None
    phone: str | None
    is_active: bool
    library_id: str
    created_at: datetime

    class Config:
        from_attributes = True


class StudentCreate(BaseModel):
    email: EmailStr
    full_name: str
    password: str = Field(min_length=6)
    roll_number: str
    department: str | None = None
    phone: str | None = None


class StudentUpdate(BaseModel):
    full_name: str | None = None
    department: str | None = None
    phone: str | None = None
    is_active: bool | None = None


class BookCreate(BaseModel):
    title: str
    author: str
    isbn: str | None = None
    category: str
    department: str
    publisher: str | None = None
    description: str | None = None
    cover_color: str | None = None


class BookUpdate(BaseModel):
    title: str | None = None
    author: str | None = None
    isbn: str | None = None
    category: str | None = None
    department: str | None = None
    publisher: str | None = None
    description: str | None = None
    cover_color: str | None = None
    is_archived: bool | None = None


class BookOut(BaseModel):
    id: int
    title: str
    author: str
    isbn: str | None
    category: str
    department: str
    publisher: str | None
    description: str | None
    cover_color: str
    is_archived: bool
    available_copies: int = 0
    total_copies: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class CopyCreate(BaseModel):
    book_id: int
    accession_number: str
    floor: str = "1"
    rack: str = "A"
    shelf: str = "1"
    condition: str = "Good"


class CopyUpdate(BaseModel):
    floor: str | None = None
    rack: str | None = None
    shelf: str | None = None
    condition: str | None = None
    status: CopyStatus | None = None


class CopyOut(BaseModel):
    id: int
    book_id: int
    copy_uid: str
    accession_number: str
    floor: str
    rack: str
    shelf: str
    status: CopyStatus
    condition: str
    book_title: str | None = None
    book_author: str | None = None
    qr_payload: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class BookWithCopies(BookOut):
    copies: list[CopyOut] = []


class CirculationRequestCreate(BaseModel):
    copy_uid: str | None = None
    accession_number: str | None = None
    request_type: RequestType
    notes: str | None = None


class DirectCirculation(BaseModel):
    student_id: int
    copy_uid: str | None = None
    accession_number: str | None = None
    action: RequestType


class RequestReview(BaseModel):
    approve: bool
    notes: str | None = None


class CirculationRequestOut(BaseModel):
    id: int
    student_id: int
    student_name: str | None = None
    student_roll: str | None = None
    copy_id: int
    copy_uid: str | None = None
    accession_number: str | None = None
    book_title: str | None = None
    request_type: RequestType
    status: RequestStatus
    notes: str | None
    loan_id: int | None
    created_at: datetime
    reviewed_at: datetime | None

    class Config:
        from_attributes = True


class LoanOut(BaseModel):
    id: int
    student_id: int
    student_name: str | None = None
    copy_id: int
    copy_uid: str | None = None
    accession_number: str | None = None
    book_title: str | None = None
    book_author: str | None = None
    status: LoanStatus
    issued_at: datetime
    due_at: datetime
    returned_at: datetime | None
    renewed_count: int
    receipt_code: str
    days_remaining: int | None = None
    is_overdue: bool = False

    class Config:
        from_attributes = True


class ReservationCreate(BaseModel):
    book_id: int


class ReservationOut(BaseModel):
    id: int
    book_id: int
    book_title: str | None = None
    student_id: int
    student_name: str | None = None
    status: ReservationStatus
    queue_position: int
    ready_copy_id: int | None
    ready_until: datetime | None
    created_at: datetime

    class Config:
        from_attributes = True


class FineOut(BaseModel):
    id: int
    student_id: int
    student_name: str | None = None
    loan_id: int
    book_title: str | None = None
    amount: float
    days_overdue: int
    status: FineStatus
    notes: str | None
    created_at: datetime
    paid_at: datetime | None

    class Config:
        from_attributes = True


class FineUpdate(BaseModel):
    status: FineStatus
    notes: str | None = None


class NotificationOut(BaseModel):
    id: int
    title: str
    message: str
    is_read: bool
    link: str | None
    created_at: datetime

    class Config:
        from_attributes = True


class AuditLogOut(BaseModel):
    id: int
    actor_id: int | None
    actor_name: str | None = None
    action: str
    entity_type: str
    entity_id: str | None
    details: str | None
    created_at: datetime

    class Config:
        from_attributes = True


class SettingsOut(BaseModel):
    max_active_loans: int
    borrowing_days: int
    fine_per_day: float
    reservation_window_hours: int
    max_renewals: int
    library_name: str

    class Config:
        from_attributes = True


class SettingsUpdate(BaseModel):
    max_active_loans: int | None = None
    borrowing_days: int | None = None
    fine_per_day: float | None = None
    reservation_window_hours: int | None = None
    max_renewals: int | None = None
    library_name: str | None = None


class OverviewStats(BaseModel):
    total_copies: int
    available_copies: int
    issued_copies: int
    overdue_books: int
    pending_requests: int
    active_students: int
    outstanding_fines: float
    total_books: int
    recent_transactions: list[LoanOut]
    weekly_circulation: list[dict[str, Any]]


class AnalyticsOut(BaseModel):
    daily_circulation: list[dict[str, Any]]
    weekly_circulation: list[dict[str, Any]]
    issue_vs_return: dict[str, int]
    most_borrowed: list[dict[str, Any]]
    category_popularity: list[dict[str, Any]]
    department_borrowing: list[dict[str, Any]]
    overdue_distribution: list[dict[str, Any]]
    inventory_utilization: dict[str, Any]
    fine_summary: dict[str, Any]


class ImportResult(BaseModel):
    total_rows: int
    created_books: int
    created_copies: int
    skipped: int
    errors: list[str]


class Message(BaseModel):
    message: str
