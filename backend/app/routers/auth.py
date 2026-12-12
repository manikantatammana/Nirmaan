
import hashlib
import pymysql
import jwt

from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.database import get_db
from app.config import settings
from app.schemas.auth import RegisterRequest, LoginRequest

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

bearer = HTTPBearer()


# Engineer registration using one-time invitation

@router.post("/register", status_code=201)
def register(data: RegisterRequest):

    code_hash = hashlib.sha256(
        data.registration_code.strip().encode("utf-8")
    ).hexdigest()

    password_hash = hash_password(data.password)

    try:
        with get_db() as db:
            with db.cursor() as cursor:

                cursor.execute(
                    """
                    SELECT id
                    FROM engineer_invitations
                    WHERE code_hash = %s
                    AND used_by IS NULL
                    AND is_revoked = FALSE
                    AND expires_at > UTC_TIMESTAMP()
                    FOR UPDATE
                    """,
                    (code_hash,)
                )

                invitation = cursor.fetchone()

                if not invitation:
                    raise HTTPException(
                        403,
                        "Invalid, expired or already used invitation code"
                    )

                cursor.execute(
                    """
                    INSERT INTO users
                    (name, username, password_hash, role, is_active)
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    (
                        data.name,
                        data.username,
                        password_hash,
                        "engineer",
                        True
                    )
                )

                engineer_id = cursor.lastrowid

                cursor.execute(
                    """
                    UPDATE engineer_invitations
                    SET used_by = %s,
                        used_at = UTC_TIMESTAMP()
                    WHERE id = %s
                    """,
                    (engineer_id, invitation["id"])
                )

            db.commit()

    except pymysql.err.IntegrityError:
        raise HTTPException(
            409,
            "Username already exists"
        )

    return {
        "message": "Engineer registered successfully"
    }


# Common authentication logic

def authenticate_user(data: LoginRequest, admin_only=False):

    with get_db() as db:
        with db.cursor() as cursor:

            cursor.execute(
                "SELECT * FROM users WHERE username = %s",
                (data.username,)
            )

            user = cursor.fetchone()

    if not user or not verify_password(
        data.password, user["password_hash"]
    ):
        raise HTTPException(
            401,
            "Invalid username or password"
        )

    # Prevent inactive accounts from logging in

    if not user["is_active"]:
        raise HTTPException(
            403,
            "Your account has been deactivated. Contact the administrator."
        )

    # Restrict administrator login

    if admin_only and user["role"] != "admin":
        raise HTTPException(
            403,
            "Administrator access required"
        )

    if not admin_only and user["role"] == "admin":
        raise HTTPException(
            403,
            "Use the administrator login page"
        )

    token = create_access_token(
        user["id"],
        user["role"]
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user["role"],
        "name": user["name"]
    }


# Normal user login

@router.post("/login")
def login(data: LoginRequest):

    return authenticate_user(data)


# Administrator login

@router.post("/admin/login")
def admin_login(data: LoginRequest):

    return authenticate_user(data, admin_only=True)


# Validate authenticated user

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer)
):
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],
            options={"require": ["sub", "exp"]}
        )

        user_id = int(payload["sub"])

    except (jwt.InvalidTokenError, ValueError, KeyError):
        raise HTTPException(
            401,
            "Invalid or expired token"
        )

    with get_db() as db:
        with db.cursor() as cursor:

            cursor.execute(
                """
                SELECT id, name, username, role, is_active
                FROM users
                WHERE id = %s
                """,
                (user_id,)
            )

            user = cursor.fetchone()

    if not user:
        raise HTTPException(
            401,
            "User not found"
        )

    if not user["is_active"]:
        raise HTTPException(
            403,
            "Your account has been deactivated"
        )

    return user


# Administrator permission check

def require_admin(user=Depends(get_current_user)):

    if user["role"] != "admin":
        raise HTTPException(
            403,
            "Administrator access required"
        )

    return user


# Normal user profile

@router.get("/me")
def profile(user=Depends(get_current_user)):

    return user


# Administrator profile

@router.get("/admin/me")
def admin_profile(user=Depends(require_admin)):

    return user
