from typing import Optional
from pydantic import BaseModel, Field, field_validator
from app.core.security import (
    VALID_YEARS, 
    validate_student_identifier, 
    validate_teacher_identifier
)

ADMIN_IDENTIFIER_PATTERN = r"^A[A-Za-z0-9]+$"
EMAIL_REGEX = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
import re


class AdminRegisterRequest(BaseModel):
    admin_id: str = Field(..., description="Admin ID (e.g. ADMIN001, starts with 'A')")
    name: str = Field(..., min_length=2, description="Admin Full Name")
    email: str = Field(..., description="Admin Email (must match Google Sign-In email)")
    password: str = Field(..., min_length=6, description="Password (minimum 6 characters)")
    confirm_password: str = Field(..., description="Confirm Password")

    @field_validator("admin_id", "name", mode="before")
    @classmethod
    def trim_whitespace(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip()
        return v

    @field_validator("email", mode="before")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if not v or not isinstance(v, str):
            raise ValueError("Email address is required.")
        v = v.strip().lower()
        if not re.match(EMAIL_REGEX, v):
            raise ValueError("Please provide a valid email address.")
        return v

    @field_validator("admin_id")
    @classmethod
    def validate_admin_id_format(cls, v: str) -> str:
        if not re.match(ADMIN_IDENTIFIER_PATTERN, v.strip(), re.IGNORECASE):
            raise ValueError("Admin ID must start with 'A' followed by alphanumeric characters (e.g., ADMIN001).")
        return v.upper()

    @field_validator("confirm_password")
    @classmethod
    def validate_passwords_match(cls, v: str, info) -> str:
        password = info.data.get("password")
        if password and v != password:
            raise ValueError("Passwords do not match.")
        return v


class AdminLoginRequest(BaseModel):
    admin_id: str = Field(..., description="Admin ID")
    password: str = Field(..., description="Password")

    @field_validator("admin_id", mode="before")
    @classmethod
    def trim_identifier(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip().upper()
        return v


class StudentRegisterRequest(BaseModel):
    roll_number: str = Field(..., description="Student Roll Number (e.g. S24A001)")
    name: str = Field(..., min_length=2, description="Student Full Name")
    email: str = Field(..., description="Student Email (must match Google Sign-In email)")
    year: str = Field(..., description="Academic Year selection")
    password: str = Field(..., min_length=6, description="Password (minimum 6 characters)")
    confirm_password: str = Field(..., description="Confirm Password")

    @field_validator("roll_number", "name", mode="before")
    @classmethod
    def trim_whitespace(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip()
        return v

    @field_validator("email", mode="before")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if not v or not isinstance(v, str):
            raise ValueError("Email address is required.")
        v = v.strip().lower()
        if not re.match(EMAIL_REGEX, v):
            raise ValueError("Please provide a valid email address.")
        return v

    @field_validator("roll_number")
    @classmethod
    def validate_roll_number_format(cls, v: str) -> str:
        if not validate_student_identifier(v):
            raise ValueError("Student Roll Number must start with 'S' followed by alphanumeric characters (e.g., S24A001).")
        return v.upper()

    @field_validator("year")
    @classmethod
    def validate_academic_year(cls, v: str) -> str:
        if v not in VALID_YEARS:
            raise ValueError(f"Invalid academic year selected. Must be one of: {', '.join(VALID_YEARS)}")
        return v

    @field_validator("confirm_password")
    @classmethod
    def validate_passwords_match(cls, v: str, info) -> str:
        password = info.data.get("password")
        if password and v != password:
            raise ValueError("Passwords do not match.")
        return v


class TeacherRegisterRequest(BaseModel):
    teacher_id: str = Field(..., description="Teacher ID (e.g. T24A001)")
    name: str = Field(..., min_length=2, description="Teacher Full Name")
    email: str = Field(..., description="Teacher Email (must match Google Sign-In email)")
    year: str = Field(..., description="Target Academic Year selection")
    subject: str = Field(..., min_length=2, description="Subject Name")
    password: str = Field(..., min_length=6, description="Password (minimum 6 characters)")
    confirm_password: str = Field(..., description="Confirm Password")

    @field_validator("teacher_id", "name", "year", "subject", mode="before")
    @classmethod
    def trim_whitespace(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip()
        return v

    @field_validator("email", mode="before")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if not v or not isinstance(v, str):
            raise ValueError("Email address is required.")
        v = v.strip().lower()
        if not re.match(EMAIL_REGEX, v):
            raise ValueError("Please provide a valid email address.")
        return v

    @field_validator("teacher_id")
    @classmethod
    def validate_teacher_id_format(cls, v: str) -> str:
        if not validate_teacher_identifier(v):
            raise ValueError("Teacher ID must start with 'T' followed by alphanumeric characters (e.g., T24A001).")
        return v.upper()

    @field_validator("year")
    @classmethod
    def validate_academic_year(cls, v: str) -> str:
        if v not in VALID_YEARS:
            raise ValueError(f"Invalid academic year selected. Must be one of: {', '.join(VALID_YEARS)}")
        return v

    @field_validator("confirm_password")
    @classmethod
    def validate_passwords_match(cls, v: str, info) -> str:
        password = info.data.get("password")
        if password and v != password:
            raise ValueError("Passwords do not match.")
        return v


class LoginRequest(BaseModel):
    identifier: str = Field(..., description="Roll Number or Teacher ID")
    password: str = Field(..., description="Password")

    @field_validator("identifier", mode="before")
    @classmethod
    def trim_identifier(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip().upper()
        return v


class UserResponse(BaseModel):
    id: str
    identifier: str
    role: str
    name: str
    email: Optional[str] = None
    year: Optional[str] = None
    subject: Optional[str] = None


class GoogleLoginRequest(BaseModel):
    credential: str = Field(..., description="Google ID Token or credential")
    role: Optional[str] = Field(None, description="Optional target role: student, teacher, or admin")


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
