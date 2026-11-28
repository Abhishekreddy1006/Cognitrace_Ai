from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError

from app.core.security import (
    get_password_hash, 
    verify_password, 
    create_access_token,
    determine_role_from_identifier
)
from app.db.mongodb import get_database
from app.schemas.auth import (
    StudentRegisterRequest,
    TeacherRegisterRequest,
    AdminRegisterRequest,
    AdminLoginRequest,
    LoginRequest,
    GoogleLoginRequest,
    TokenResponse,
    UserResponse
)
from app.services.google_auth_service import GoogleAuthService
from app.api.deps import get_current_user

router = APIRouter()


# ── Admin Registration ───────────────────────────────────────────────────────

@router.post("/register/admin", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register_admin(req: AdminRegisterRequest):
    """
    Register a new admin account.
    Admin IDs must start with 'A' (e.g. ADMIN001).
    """
    database = await get_database()
    admin_id = req.admin_id.upper()
    email = req.email.lower().strip()

    existing_user = await database.users.find_one({"identifier": admin_id})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this Admin ID already exists."
        )

    existing_email = await database.users.find_one({"email": email})
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this Email address already exists. Please sign in instead."
        )

    password_hash = get_password_hash(req.password)
    now = datetime.now(timezone.utc)

    try:
        user_doc = {
            "identifier": admin_id,
            "email": email,
            "role": "admin",
            "password_hash": password_hash,
            "created_at": now
        }
        user_result = await database.users.insert_one(user_doc)
        user_id = str(user_result.inserted_id)

        admin_doc = {
            "user_id": user_id,
            "admin_id": admin_id,
            "email": email,
            "name": req.name,
            "created_at": now
        }
        await database.admins.insert_one(admin_doc)

        access_token = create_access_token({
            "sub": user_id,
            "identifier": admin_id,
            "role": "admin"
        })

        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse(
                id=user_id,
                identifier=admin_id,
                email=email,
                role="admin",
                name=req.name
            )
        )
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this Admin ID or Email already exists."
        )


# ── Admin Login ──────────────────────────────────────────────────────────────

@router.post("/login/admin", response_model=TokenResponse)
async def login_admin(req: AdminLoginRequest):
    """
    Dedicated admin login endpoint.
    """
    database = await get_database()
    admin_id = req.admin_id.upper()

    user = await database.users.find_one({"identifier": admin_id, "role": "admin"})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Admin ID or password."
        )

    if not verify_password(req.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Admin ID or password."
        )

    user_id = str(user["_id"])
    profile = await database.admins.find_one({"user_id": user_id})
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Admin profile data is missing."
        )

    access_token = create_access_token({
        "sub": user_id,
        "identifier": admin_id,
        "role": "admin"
    })

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(
            id=user_id,
            identifier=admin_id,
            email=user.get("email"),
            role="admin",
            name=profile.get("name", "")
        )
    )


# ── Student Registration ─────────────────────────────────────────────────────

@router.post("/register/student", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register_student(req: StudentRegisterRequest):
    """
    Register a new student account.
    Prevents duplicate Roll Numbers and duplicate emails.
    """
    database = await get_database()
    roll_number = req.roll_number.upper()
    email = req.email.lower().strip()

    existing_user = await database.users.find_one({"identifier": roll_number})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this Roll Number already exists."
        )

    existing_email = await database.users.find_one({"email": email})
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this Email address already exists. Please sign in instead."
        )

    password_hash = get_password_hash(req.password)
    now = datetime.now(timezone.utc)

    try:
        user_doc = {
            "identifier": roll_number,
            "email": email,
            "role": "student",
            "password_hash": password_hash,
            "created_at": now
        }
        user_result = await database.users.insert_one(user_doc)
        user_id = str(user_result.inserted_id)

        student_doc = {
            "user_id": user_id,
            "roll_number": roll_number,
            "email": email,
            "name": req.name,
            "year": req.year,
            "created_at": now
        }
        await database.students.insert_one(student_doc)

        access_token = create_access_token({
            "sub": user_id,
            "identifier": roll_number,
            "role": "student"
        })

        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse(
                id=user_id,
                identifier=roll_number,
                email=email,
                role="student",
                name=req.name,
                year=req.year
            )
        )
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this Roll Number or Email already exists."
        )


# ── Teacher Registration ─────────────────────────────────────────────────────

@router.post("/register/teacher", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register_teacher(req: TeacherRegisterRequest):
    """
    Register a new teacher account.
    Prevents duplicate Teacher IDs and duplicate emails.
    """
    database = await get_database()
    teacher_id = req.teacher_id.upper()
    email = req.email.lower().strip()

    existing_user = await database.users.find_one({"identifier": teacher_id})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this Teacher ID already exists."
        )

    existing_email = await database.users.find_one({"email": email})
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this Email address already exists. Please sign in instead."
        )

    password_hash = get_password_hash(req.password)
    now = datetime.now(timezone.utc)

    try:
        user_doc = {
            "identifier": teacher_id,
            "email": email,
            "role": "teacher",
            "password_hash": password_hash,
            "created_at": now
        }
        user_result = await database.users.insert_one(user_doc)
        user_id = str(user_result.inserted_id)

        teacher_doc = {
            "user_id": user_id,
            "teacher_id": teacher_id,
            "email": email,
            "name": req.name,
            "year": req.year,
            "subject": req.subject,
            "created_at": now
        }
        await database.teachers.insert_one(teacher_doc)

        access_token = create_access_token({
            "sub": user_id,
            "identifier": teacher_id,
            "role": "teacher"
        })

        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user=UserResponse(
                id=user_id,
                identifier=teacher_id,
                email=email,
                role="teacher",
                name=req.name,
                year=req.year,
                subject=req.subject
            )
        )
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this Teacher ID or Email already exists."
        )


# ── Unified Login (Student / Teacher) ───────────────────────────────────────

@router.post("/login", response_model=TokenResponse)
async def login(req: LoginRequest):
    """
    Unified login for Students and Teachers.
    Determines role automatically from registered account identity.
    """
    identifier = req.identifier.upper()

    role_type = determine_role_from_identifier(identifier)
    if not role_type:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid identifier format. Roll Number must start with 'S' and Teacher ID must start with 'T'."
        )

    database = await get_database()
    user = await database.users.find_one({"identifier": identifier})

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Roll Number / Teacher ID or password."
        )

    if not verify_password(req.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Roll Number / Teacher ID or password."
        )

    user_id = str(user["_id"])
    user_role = user["role"]

    profile = None
    if user_role == "student":
        profile = await database.students.find_one({"user_id": user_id})
    elif user_role == "teacher":
        profile = await database.teachers.find_one({"user_id": user_id})

    if not profile:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Account profile data is missing."
        )

    access_token = create_access_token({
        "sub": user_id,
        "identifier": user["identifier"],
        "role": user_role
    })

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(
            id=user_id,
            identifier=user["identifier"],
            role=user_role,
            email=user.get("email"),
            name=profile.get("name", ""),
            year=profile.get("year", ""),
            subject=profile.get("subject") if user_role == "teacher" else None
        )
    )


# ── Google OAuth Login (Student / Teacher / Admin) ───────────────────────────

@router.post("/google-login", response_model=TokenResponse)
async def google_login(req: GoogleLoginRequest):
    """
    Authenticate a user via Google OAuth ID token.
    1. Verifies the token using Google OAuth.
    2. Matches the verified email against MongoDB registered accounts.
    3. Validates role constraints (Student / Teacher / Admin).
    4. Issues the platform's standard JWT access token.
    Does NOT auto-create accounts: unregistered emails are rejected.
    """
    google_profile = GoogleAuthService.verify_google_id_token(req.credential)
    google_email = google_profile["email"].lower().strip()
    google_sub = google_profile.get("sub", "")

    database = await get_database()
    user = await database.users.find_one({"email": google_email})

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This Google email is not registered. Please register first."
        )

    user_role = user.get("role")

    # Enforce strict role matching if a specific role was requested or selected on login page
    if req.role and user_role != req.role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Please select the Google account you used during registration. This account is registered as a {user_role.capitalize()}, not an authorized {req.role.capitalize()}."
        )

    user_id = str(user["_id"])
    identifier = user["identifier"]

    # Link Google Sub ID & mark auth provider
    await database.users.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "google_id": google_sub,
                "auth_provider": "google",
                "last_google_login": datetime.now(timezone.utc)
            }
        }
    )

    profile = None
    if user_role == "student":
        profile = await database.students.find_one({"user_id": user_id})
    elif user_role == "teacher":
        profile = await database.teachers.find_one({"user_id": user_id})
    elif user_role == "admin":
        profile = await database.admins.find_one({"user_id": user_id})

    if not profile:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Account profile data for {identifier} is missing."
        )

    access_token = create_access_token({
        "sub": user_id,
        "identifier": identifier,
        "role": user_role
    })

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(
            id=user_id,
            identifier=identifier,
            role=user_role,
            email=google_email,
            name=profile.get("name", ""),
            year=profile.get("year", ""),
            subject=profile.get("subject") if user_role == "teacher" else None
        )
    )


# ── Get Current User ─────────────────────────────────────────────────────────

@router.get("/me", response_model=UserResponse)
async def get_my_profile(current_user: dict = Depends(get_current_user)):
    """
    Retrieve authenticated user profile details.
    """
    return UserResponse(
        id=current_user["id"],
        identifier=current_user["identifier"],
        role=current_user["role"],
        email=current_user.get("email"),
        name=current_user["name"],
        year=current_user.get("year"),
        subject=current_user.get("subject")
    )


# ── Logout ───────────────────────────────────────────────────────────────────

@router.post("/logout")
async def logout(current_user: dict = Depends(get_current_user)):
    """
    Logout endpoint confirmation.
    Client clears local JWT token upon receiving this response.
    """
    return {"message": "Successfully logged out."}
