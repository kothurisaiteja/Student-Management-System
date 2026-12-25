
# ==========================================
# PYDANTIC - DATA VALIDATION
# ==========================================

# Pydantic validates whether received data
# follows the required schema and rules.

from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    field_validator,
    computed_field
)

import json
from pathlib import Path


# ==========================================
# STEP 1 - THE PROBLEM
# ==========================================

# A normal dictionary accepts anything.
# Nobody automatically validates the data.

stud = {
    "name": "",
    "age": "twenty",
    "marks": 1000,
    "email": "invalid-email"
}


# ==========================================
# STEP 2 - BASE MODEL + TYPE HINTS
# ==========================================

# We describe a student once.
# Pydantic validates every student using this model.

class SimpleStudent(BaseModel):

    name: str
    age: int
    marks: int


s = SimpleStudent(
    name="Teja",
    age=21,
    marks=98
)


# ==========================================
# STEP 3 - FIELD() RULES
# ==========================================

# gt = Greater than
# ge = Greater than or equal to
# lt = Less than
# le = Less than or equal to

class RuleStudent(BaseModel):

    name: str = Field(
        min_length=2,
        max_length=50
    )

    age: int = Field(
        gt=1,
        lt=100
    )

    marks: int = Field(
        ...,
        gt=0,
        lt=100
    )

    course: str = "Python"

    phone: str | None = None


# ==========================================
# STEP 4 - EMAILSTR
# ==========================================

# EmailStr checks whether the input
# has a valid email format.

class EmailStudent(BaseModel):

    name: str

    email: EmailStr


s1 = EmailStudent(
    name="Saiteja",
    email="student@example.com"
)


# ==========================================
# STEP 5 - FINAL STUDENT MODEL
# ==========================================

# field_validator -> Custom validation
# computed_field  -> Automatically calculated field

class Student(BaseModel):

    id: str = Field(
        ...,
        min_length=1,
        max_length=20,
        examples=["S001"]
    )

    name: str = Field(
        ...,
        min_length=2,
        max_length=100
    )

    age: int = Field(
        ...,
        gt=0,
        le=100
    )

    course: str = Field(
        ...,
        min_length=2,
        max_length=100
    )

    marks: int = Field(
        ...,
        ge=0,
        le=100
    )

    email: EmailStr

    # Custom validation:
    # Name must contain only letters and spaces.

    @field_validator("name")
    @classmethod
    def check_name(cls, value):

        if not value.replace(" ", "").isalpha():

            raise ValueError(
                "Name must contain only letters and spaces"
            )

        return value.title()

    # Automatically calculate grade.

    @computed_field
    @property
    def grade(self) -> str:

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


# Create a new student object.

new_student = Student(
    id="S002",
    name="Kothuri Saiteja",
    age=21,
    course="Electronics and Communication Engineering",
    marks=92,
    email="student@example.com"
)


# ==========================================
# STEP 6 - MODEL_DUMP()
# ==========================================

# Converts a Pydantic model into a Python dictionary.

data = new_student.model_dump()

print("Student Dictionary:")
print(data)


# ==========================================
# STEP 7 - VALIDATE REAL JSON DATA
# ==========================================

# Expected students.json format:
#
# {
#     "S001": {
#         "name": "Teja",
#         "age": 21,
#         "course": "Python",
#         "marks": 85,
#         "email": "student@example.com"
#     }
# }

json_file = Path("students.json")

if json_file.exists():

    with json_file.open("r", encoding="utf-8") as file:

        raw = json.load(file)

    for student_id, info in raw.items():

        student = Student(
            id=student_id,
            **info
        )

        print(student.model_dump())

else:

    print("students.json not found. Skipping JSON validation.")


# ==========================================
# STEP 8 - STUDENT UPDATE MODEL
# ==========================================

# All fields are optional because
# the user may update only selected fields.

class StudentUpdate(BaseModel):

    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    age: int | None = Field(
        default=None,
        gt=0,
        le=100
    )

    course: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    marks: int | None = Field(
        default=None,
        ge=0,
        le=100
    )

    email: EmailStr | None = None

    @field_validator("name")
    @classmethod
    def check_name(cls, value):

        if value is None:
            return value

        if not value.replace(" ", "").isalpha():

            raise ValueError(
                "Name must contain only letters and spaces"
            )

        return value.title()


# Example: Update only marks.

updated_student = StudentUpdate(
    marks=95
)

print("Update Data:")
print(updated_student.model_dump(exclude_unset=True))
