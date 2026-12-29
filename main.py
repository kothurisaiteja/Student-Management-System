
# ==========================================
# 1. IMPORTS
# ==========================================

import os

from dotenv import load_dotenv

from fastapi import FastAPI, Depends, Path, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import (
    create_engine,
    String,
    Column,
    Integer,
    func
)
from sqlalchemy.orm import (
    sessionmaker,
    DeclarativeBase,
    Session
)
from sqlalchemy.exc import IntegrityError

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    computed_field
)


# ==========================================
# 2. DATABASE CONFIGURATION
# ==========================================

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not configured in .env file")

engine = create_engine(DATABASE_URL)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False
)


# ==========================================
# 3. DATABASE BASE MODEL
# ==========================================

class Base(DeclarativeBase):
    pass


# ==========================================
# 4. SQLALCHEMY STUDENT MODEL
# ==========================================

class StudentDB(Base):

    __tablename__ = "student_management"

    id = Column(String, primary_key=True)
    name = Column(String(50), nullable=False)
    age = Column(Integer, nullable=False)
    course = Column(String(50), nullable=False)
    marks = Column(Integer, nullable=False)
    email = Column(String, unique=True, nullable=False)


# Create database tables if they do not exist
Base.metadata.create_all(bind=engine)


# ==========================================
# 5. PYDANTIC SCHEMAS - INPUT
# ==========================================

class StudentCreate(BaseModel):

    id: str = Field(..., min_length=1, max_length=20, examples=["S002"])
    name: str = Field(..., min_length=2, max_length=50)
    age: int = Field(..., gt=0, le=100)
    email: EmailStr
    course: str = Field(..., min_length=2, max_length=50)
    marks: int = Field(..., ge=0, le=100)

    @field_validator("name")
    @classmethod
    def Check_name(cls, value):

        if not value.replace(" ", "").isalpha():
            raise ValueError(
                "Name must contain only letters and spaces"
            )

        return value.title()


# ==========================================
# 6. PYDANTIC SCHEMA - UPDATE
# ==========================================

class StudentUpdate(BaseModel):

    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=50
    )

    age: int | None = Field(
        default=None,
        gt=0,
        le=100
    )

    course: str | None = Field(
        default=None,
        min_length=2,
        max_length=50
    )

    marks: int | None = Field(
        default=None,
        ge=0,
        le=100
    )

    email: EmailStr | None = None

    @field_validator("name")
    @classmethod
    def Check_name(cls, value):

        if value is None:
            return value

        if not value.replace(" ", "").isalpha():
            raise ValueError(
                "Name must contain only letters and spaces"
            )

        return value.title()


# ==========================================
# 7. PYDANTIC SCHEMA - OUTPUT
# ==========================================

class StudentResponse(StudentCreate):

    model_config = ConfigDict(from_attributes=True)

    @computed_field
    @property
    def Grade(self) -> str:

        if self.marks >= 90:
            return "A+"

        elif self.marks >= 80:
            return "A"

        elif self.marks >= 70:
            return "B"

        elif self.marks >= 60:
            return "C"

        elif self.marks >= 50:
            return "D"

        else:
            return "F"


# ==========================================
# 8. DATABASE SESSION DEPENDENCY
# ==========================================

def get_db():

    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()


# ==========================================
# 9. FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="Student Management System API",
    description="API for managing student records",
    version="1.0.0"
)


# ==========================================
# 10. CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://student-management-system-byteja.vercel.app"
    ],
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=True
)


# ==========================================
# 11. GET SINGLE STUDENT
# ==========================================

@app.get(
    "/student/{student_id}",
    response_model=StudentResponse,
    tags=["GET ROUTES"]
)
def get_student(

    student_id: str = Path(
        ...,
        description="The ID of the student"
    ),

    db: Session = Depends(get_db)

):

    student = db.get(StudentDB, student_id)

    if student is None:

        raise HTTPException(
            status_code=404,
            detail=f"Student with ID {student_id} not found"
        )

    return student


# ==========================================
# 12. CREATE STUDENT
# ==========================================

@app.post(
    "/CreateStudent",
    status_code=201,
    response_model=StudentResponse,
    tags=["POST ROUTES"]
)
def create_student(

    student: StudentCreate,

    db: Session = Depends(get_db)

):

    # Check duplicate student ID
    if db.get(StudentDB, student.id):

        raise HTTPException(
            status_code=409,
            detail=f"Student with ID '{student.id}' already exists"
        )

    new_student = StudentDB(
        **student.model_dump()
    )

    db.add(new_student)

    try:

        db.commit()

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email address is already in use"
        )

    db.refresh(new_student)

    return new_student


# ==========================================
# 13. UPDATE STUDENT
# ==========================================

@app.put(
    "/UpdateStudent/{student_id}",
    response_model=StudentResponse,
    tags=["PUT ROUTES"]
)
def UpdateStudent(

    student: StudentUpdate,

    student_id: str = Path(
        ...,
        description="The ID of the student"
    ),

    db: Session = Depends(get_db)

):

    existing_student = db.get(
        StudentDB,
        student_id
    )

    if existing_student is None:

        raise HTTPException(
            status_code=404,
            detail=f"Student with ID {student_id} does not exist"
        )

    # Get only the fields provided by the user.
    # Ignore fields explicitly set to None.
    changes = student.model_dump(
        exclude_unset=True,
        exclude_none=True
    )

    if not changes:

        raise HTTPException(
            status_code=400,
            detail="No valid fields provided for update"
        )

    # Update SQLAlchemy object
    for key, value in changes.items():

        setattr(
            existing_student,
            key,
            value
        )

    try:

        db.commit()

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email address is already in use"
        )

    db.refresh(existing_student)

    return existing_student


# ==========================================
# 14. DELETE STUDENT
# ==========================================

@app.delete(
    "/DeleteStudent/{student_id}",
    tags=["DELETE ROUTES"]
)
def DeleteStudent(

    student_id: str = Path(
        ...,
        description="The ID of the student"
    ),

    db: Session = Depends(get_db)

):

    student = db.get(
        StudentDB,
        student_id
    )

    if student is None:

        raise HTTPException(
            status_code=404,
            detail=f"Student with ID {student_id} does not exist"
        )

    db.delete(student)

    db.commit()

    return {
        "message": f"Student with ID {student_id} deleted successfully"
    }


# ==========================================
# 15. GET ALL STUDENTS
#     FILTER + SORT + PAGINATION
# ==========================================

Sort_Filter = ["marks", "age", "name"]

Sort_Order = ["asc", "desc"]


@app.get(
    "/students",
    tags=["GET ROUTES"]
)
def get_all(

    course: str | None = Query(
        default=None,
        description="Filter students by course",
        examples=["Python"]
    ),

    sort_by: str | None = Query(
        default=None,
        description="Sort by marks, age or name"
    ),

    order: str = Query(
        default="asc",
        description="Sorting order: asc or desc"
    ),

    page: int = Query(
        default=1,
        ge=1,
        description="Page number"
    ),

    limit: int = Query(
        default=10,
        ge=1,
        le=100,
        description="Number of students per page"
    ),

    db: Session = Depends(get_db)

):

    # Normalize input
    if sort_by is not None:
        sort_by = sort_by.lower()

    order = order.lower()

    # Validate sorting column
    if sort_by is not None and sort_by not in Sort_Filter:

        raise HTTPException(
            status_code=400,
            detail=f"Invalid sort_by. Choose from {Sort_Filter}"
        )

    # Validate sorting order
    if order not in Sort_Order:

        raise HTTPException(
            status_code=400,
            detail=f"Invalid order. Choose from {Sort_Order}"
        )

    # Initial query
    query = db.query(StudentDB)

    # Filter by course
    if course:

        query = query.filter(
            func.lower(StudentDB.course) == course.strip().lower()
        )

    # Count total filtered students
    total_students = query.count()

    # Sorting
    if sort_by:

        column = getattr(
            StudentDB,
            sort_by
        )

        if order == "desc":

            query = query.order_by(
                column.desc()
            )

        else:

            query = query.order_by(
                column.asc()
            )

    else:

        query = query.order_by(
            StudentDB.id.asc()
        )

    # Pagination
    start = (page - 1) * limit

    students = query.offset(
        start
    ).limit(
        limit
    ).all()

    return {

        "page": page,

        "limit": limit,

        "total_students": total_students,

        "students": students

    }


# ==========================================
# 16. ROOT ENDPOINT
# ==========================================

@app.get("/", tags=["HOME"])
def home():

    return {
        "message": "Welcome to Student Management System API",
        "docs": "/docs",
        "status": "Running"
    }
