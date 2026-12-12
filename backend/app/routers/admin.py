
import secrets
import hashlib

from fastapi import APIRouter, Depends, HTTPException

from app.database import get_db
from app.routers.auth import require_admin


router = APIRouter(
    prefix="/admin",
    tags=["Administration"]
)


@router.post("/invitations", status_code=201)
def generate_invitation(admin=Depends(require_admin)):

    code = secrets.token_urlsafe(24)

    code_hash = hashlib.sha256(
        code.encode("utf-8")
    ).hexdigest()

    with get_db() as db:
        with db.cursor() as cursor:

            cursor.execute(
                """
                INSERT INTO engineer_invitations
                (code_hash, created_by, expires_at)
                VALUES (
                    %s, %s,
                    DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR)
                )
                """,
                (code_hash, admin["id"])
            )

            invitation_id = cursor.lastrowid

            cursor.execute(
                """
                SELECT expires_at
                FROM engineer_invitations
                WHERE id = %s
                """,
                (invitation_id,)
            )

            invitation = cursor.fetchone()

        db.commit()

    return {
        "message": "Invitation generated successfully",
        "invitation_id": invitation_id,
        "registration_code": code,
        "expires_at": invitation["expires_at"].isoformat() + "Z"
    }


@router.get("/invitations")
def list_invitations(admin=Depends(require_admin)):

    with get_db() as db:
        with db.cursor() as cursor:

            cursor.execute(
                """
                SELECT
                    i.id,
                    i.created_at,
                    i.expires_at,
                    i.used_at,
                    u.username AS used_by,
                    CASE
                        WHEN i.used_by IS NOT NULL THEN 'used'
                        WHEN i.is_revoked = TRUE THEN 'revoked'
                        WHEN i.expires_at <= UTC_TIMESTAMP()
                            THEN 'expired'
                        ELSE 'available'
                    END AS status
                FROM engineer_invitations i
                LEFT JOIN users u ON i.used_by = u.id
                ORDER BY i.id DESC
                """
            )

            invitations = cursor.fetchall()

    for invitation in invitations:
        invitation["expires_at"] = (
            invitation["expires_at"].isoformat() + "Z"
        )

        if invitation["used_at"]:
            invitation["used_at"] = (
                invitation["used_at"].isoformat() + "Z"
            )

    return invitations


@router.patch("/invitations/{invitation_id}/revoke")
def revoke_invitation(
    invitation_id: int,
    admin=Depends(require_admin)
):

    with get_db() as db:
        with db.cursor() as cursor:

            cursor.execute(
                """
                UPDATE engineer_invitations
                SET is_revoked = TRUE
                WHERE id = %s
                AND used_by IS NULL
                AND is_revoked = FALSE
                AND expires_at > UTC_TIMESTAMP()
                """,
                (invitation_id,)
            )

            if cursor.rowcount == 0:
                raise HTTPException(
                    400,
                    "Invitation is unavailable or cannot be revoked"
                )

        db.commit()

    return {
        "message": "Invitation revoked successfully"
    }

@router.get("/engineers")
def list_engineers(admin=Depends(require_admin)):

    with get_db() as db:
        with db.cursor() as cursor:

            cursor.execute(
                """
                SELECT
                    u.id,
                    u.name,
                    u.username,
                    u.is_active,
                    (
                        SELECT COUNT(*)
                        FROM projects p
                        WHERE p.engineer_id = u.id
                    ) AS project_count
                FROM users u
                WHERE u.role = 'engineer'
                ORDER BY u.id DESC
                """
            )

            engineers = cursor.fetchall()

    return engineers


@router.patch("/engineers/{engineer_id}/deactivate")
def deactivate_engineer(
    engineer_id: int,
    admin=Depends(require_admin)
):

    with get_db() as db:
        with db.cursor() as cursor:

            cursor.execute(
                """
                SELECT id, is_active
                FROM users
                WHERE id = %s
                AND role = 'engineer'
                FOR UPDATE
                """,
                (engineer_id,)
            )

            engineer = cursor.fetchone()

            if not engineer:
                raise HTTPException(
                    404,
                    "Engineer not found"
                )

            if not engineer["is_active"]:
                raise HTTPException(
                    400,
                    "Engineer is already deactivated"
                )

            cursor.execute(
                """
                UPDATE users
                SET is_active = FALSE
                WHERE id = %s
                AND role = 'engineer'
                """,
                (engineer_id,)
            )

        db.commit()

    return {
        "message": "Engineer deactivated successfully"
    }


@router.patch("/engineers/{engineer_id}/activate")
def activate_engineer(
    engineer_id: int,
    admin=Depends(require_admin)
):

    with get_db() as db:
        with db.cursor() as cursor:

            cursor.execute(
                """
                SELECT id, is_active
                FROM users
                WHERE id = %s
                AND role = 'engineer'
                FOR UPDATE
                """,
                (engineer_id,)
            )

            engineer = cursor.fetchone()

            if not engineer:
                raise HTTPException(
                    404,
                    "Engineer not found"
                )

            if engineer["is_active"]:
                raise HTTPException(
                    400,
                    "Engineer is already active"
                )

            cursor.execute(
                """
                UPDATE users
                SET is_active = TRUE
                WHERE id = %s
                AND role = 'engineer'
                """,
                (engineer_id,)
            )

        db.commit()

    return {
        "message": "Engineer activated successfully"
    }
