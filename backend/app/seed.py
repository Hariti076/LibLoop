from datetime import timedelta

from sqlalchemy.orm import Session

from app.models import (
    Book,
    BookCopy,
    CirculationRequest,
    CopyStatus,
    Fine,
    FineStatus,
    Loan,
    LoanStatus,
    Notification,
    RequestStatus,
    RequestType,
    Reservation,
    ReservationStatus,
    User,
    UserRole,
)
from app.security import hash_password
from app.services.circulation import receipt_code, utcnow
from app.services.qr import generate_copy_uid, generate_library_id, save_qr_png
from app.services.settings_svc import get_or_create_settings

BOOKS = [
    ("Introduction to Algorithms", "Cormen et al.", "9780262033848", "Computer Science", "CSE", "MIT Press"),
    ("Clean Code", "Robert C. Martin", "9780132350884", "Software Engineering", "CSE", "Prentice Hall"),
    ("Operating System Concepts", "Silberschatz", "9781118063330", "Computer Science", "CSE", "Wiley"),
    ("Database System Concepts", "Silberschatz", "9780073523323", "Database", "CSE", "McGraw-Hill"),
    ("Computer Networks", "Tanenbaum", "9780132126953", "Networking", "CSE", "Pearson"),
    ("Artificial Intelligence", "Russell & Norvig", "9780136042594", "AI", "CSE", "Pearson"),
    ("Digital Design", "Morris Mano", "9780132774208", "Electronics", "ECE", "Pearson"),
    ("Signals and Systems", "Oppenheim", "9780138147570", "Electronics", "ECE", "Prentice Hall"),
    ("Microelectronic Circuits", "Sedra/Smith", "9780199339136", "Electronics", "ECE", "Oxford"),
    ("Engineering Mechanics", "Timoshenko", "9788123908946", "Mechanics", "ME", "CBS"),
    ("Thermodynamics", "Cengel", "9780073398174", "Thermal", "ME", "McGraw-Hill"),
    ("Fluid Mechanics", "White", "9780073398273", "Fluid", "ME", "McGraw-Hill"),
    ("Strength of Materials", "R S Khurmi", "9788121925242", "Civil", "CE", "S Chand"),
    ("Surveying Vol 1", "B C Punmia", "9788170088530", "Civil", "CE", "Laxmi"),
    ("Concrete Technology", "M S Shetty", "9788121900034", "Civil", "CE", "S Chand"),
    ("Circuit Theory", "A Chakrabarti", "9788173810640", "Electrical", "EEE", "Dhanpat Rai"),
    ("Power System Engineering", "Nagrath & Kothari", "9780070647916", "Electrical", "EEE", "McGraw-Hill"),
    ("Control Systems", "Nagrath & Gopal", "9788122420081", "Electrical", "EEE", "New Age"),
    ("Discrete Mathematics", "Rosen", "9780073383095", "Mathematics", "CSE", "McGraw-Hill"),
    ("Linear Algebra", "Gilbert Strang", "9780980232776", "Mathematics", "S&H", "Wellesley"),
    ("Engineering Physics", "H K Malik", "9780070671539", "Physics", "S&H", "McGraw-Hill"),
    ("Engineering Chemistry", "Jain & Jain", "9788126519880", "Chemistry", "S&H", "Dhanpat Rai"),
    ("Business Communication", "Lesikar", "9780073401751", "Management", "MBA", "McGraw-Hill"),
    ("Principles of Management", "Koontz", "9780071067676", "Management", "MBA", "McGraw-Hill"),
    ("Python Crash Course", "Eric Matthes", "9781593279288", "Programming", "CSE", "No Starch"),
]

STUDENTS = [
    ("student@libloop.demo", "Student@123", "Aarav Sharma", "21CS001", "CSE"),
    ("priya@libloop.demo", "Student@123", "Priya Nair", "21CS014", "CSE"),
    ("rahul@libloop.demo", "Student@123", "Rahul Verma", "21ECE007", "ECE"),
    ("ananya@libloop.demo", "Student@123", "Ananya Reddy", "21ME022", "ME"),
    ("vikram@libloop.demo", "Student@123", "Vikram Singh", "21CE011", "CE"),
    ("sneha@libloop.demo", "Student@123", "Sneha Iyer", "21EEE019", "EEE"),
    ("karthik@libloop.demo", "Student@123", "Karthik Rao", "22CS033", "CSE"),
    ("meera@libloop.demo", "Student@123", "Meera Patel", "22ECE041", "ECE"),
    ("aditya@libloop.demo", "Student@123", "Aditya Joshi", "22ME008", "ME"),
    ("divya@libloop.demo", "Student@123", "Divya Krishnan", "22MBA002", "MBA"),
]

COVERS = ["#123D32", "#1B4D3E", "#0F766E", "#14532D", "#1E3A5F", "#3F2E1F", "#4A3728", "#18212B"]


def seed_database(db: Session) -> None:
    get_or_create_settings(db)
    if db.query(User).filter(User.email == "admin@libloop.demo").first():
        return

    admin = User(
        email="admin@libloop.demo",
        password_hash=hash_password("LibLoop@123"),
        full_name="Library Admin",
        role=UserRole.LIBRARIAN,
        library_id=generate_library_id("librarian"),
        department="Library",
    )
    db.add(admin)
    db.flush()

    students: list[User] = []
    for email, password, name, roll, dept in STUDENTS:
        u = User(
            email=email,
            password_hash=hash_password(password),
            full_name=name,
            role=UserRole.STUDENT,
            roll_number=roll,
            department=dept,
            library_id=generate_library_id("student"),
        )
        db.add(u)
        students.append(u)
    db.flush()

    copies: list[BookCopy] = []
    books: list[Book] = []
    acc_counter = 10001
    for i, (title, author, isbn, category, dept, publisher) in enumerate(BOOKS):
        book = Book(
            title=title,
            author=author,
            isbn=isbn,
            category=category,
            department=dept,
            publisher=publisher,
            description=f"{title} by {author}. PVPSIT Central Library collection.",
            cover_color=COVERS[i % len(COVERS)],
        )
        db.add(book)
        db.flush()
        books.append(book)
        n_copies = 2 if i < 15 else 1
        for c in range(n_copies):
            uid = generate_copy_uid()
            copy = BookCopy(
                book_id=book.id,
                copy_uid=uid,
                accession_number=f"ACC-{acc_counter}",
                floor=str(1 + (i % 3)),
                rack=chr(65 + (i % 8)),
                shelf=str(1 + (c % 4)),
                status=CopyStatus.AVAILABLE,
                condition="Good",
            )
            db.add(copy)
            copies.append(copy)
            save_qr_png(uid)
            acc_counter += 1
    db.flush()

    now = utcnow()
    # Issued loans
    loan1 = Loan(
        student_id=students[0].id,
        copy_id=copies[0].id,
        issued_by=admin.id,
        status=LoanStatus.ACTIVE,
        issued_at=now - timedelta(days=3),
        due_at=now + timedelta(days=11),
        receipt_code=receipt_code("ISS"),
    )
    copies[0].status = CopyStatus.ISSUED
    db.add(loan1)

    loan2 = Loan(
        student_id=students[1].id,
        copy_id=copies[2].id,
        issued_by=admin.id,
        status=LoanStatus.ACTIVE,
        issued_at=now - timedelta(days=5),
        due_at=now + timedelta(days=9),
        receipt_code=receipt_code("ISS"),
    )
    copies[2].status = CopyStatus.ISSUED
    db.add(loan2)

    # Overdue
    overdue = Loan(
        student_id=students[2].id,
        copy_id=copies[4].id,
        issued_by=admin.id,
        status=LoanStatus.OVERDUE,
        issued_at=now - timedelta(days=20),
        due_at=now - timedelta(days=6),
        receipt_code=receipt_code("ISS"),
    )
    copies[4].status = CopyStatus.ISSUED
    db.add(overdue)
    db.flush()
    db.add(
        Fine(
            student_id=students[2].id,
            loan_id=overdue.id,
            amount=12.0,
            days_overdue=6,
            status=FineStatus.PENDING,
            notes="Seed overdue fine",
        )
    )

    # Historical returned loans for analytics
    for i in range(8):
        hist_copy = copies[10 + i]
        hist = Loan(
            student_id=students[i % len(students)].id,
            copy_id=hist_copy.id,
            issued_by=admin.id,
            status=LoanStatus.RETURNED,
            issued_at=now - timedelta(days=30 - i * 2),
            due_at=now - timedelta(days=16 - i * 2),
            returned_at=now - timedelta(days=14 - i),
            receipt_code=receipt_code("ISS"),
        )
        db.add(hist)

    # Pending requests
    pending_issue = CirculationRequest(
        student_id=students[3].id,
        copy_id=copies[6].id,
        request_type=RequestType.ISSUE,
        status=RequestStatus.PENDING,
    )
    db.add(pending_issue)

    pending_return = CirculationRequest(
        student_id=students[0].id,
        copy_id=copies[0].id,
        request_type=RequestType.RETURN,
        status=RequestStatus.PENDING,
        loan_id=loan1.id,
    )
    db.add(pending_return)

    # Reservations — make a title fully issued then reserve
    copies[8].status = CopyStatus.ISSUED
    copies[9].status = CopyStatus.ISSUED
    db.add(
        Loan(
            student_id=students[4].id,
            copy_id=copies[8].id,
            issued_by=admin.id,
            status=LoanStatus.ACTIVE,
            issued_at=now - timedelta(days=2),
            due_at=now + timedelta(days=12),
            receipt_code=receipt_code("ISS"),
        )
    )
    db.add(
        Loan(
            student_id=students[5].id,
            copy_id=copies[9].id,
            issued_by=admin.id,
            status=LoanStatus.ACTIVE,
            issued_at=now - timedelta(days=1),
            due_at=now + timedelta(days=13),
            receipt_code=receipt_code("ISS"),
        )
    )
    db.add(
        Reservation(
            book_id=books[4].id,
            student_id=students[6].id,
            status=ReservationStatus.WAITING,
            queue_position=1,
        )
    )
    db.add(
        Reservation(
            book_id=books[4].id,
            student_id=students[7].id,
            status=ReservationStatus.WAITING,
            queue_position=2,
        )
    )

    for s in students[:5]:
        db.add(
            Notification(
                user_id=s.id,
                title="Welcome to LibLoop",
                message="Scan. Borrow. Return. Repeat. Your digital library ID is ready.",
                link="/student",
            )
        )

    db.commit()
