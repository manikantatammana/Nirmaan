
from datetime import date
from pathlib import Path
from uuid import uuid4
from app.config import settings

from fastapi import (
    APIRouter, Depends, HTTPException,
    Form, File, UploadFile
)
from fastapi.responses import FileResponse
import pymysql

from app.database import get_db
from app.routers.auth import get_current_user
from app.core.permissions import check_project_access

router = APIRouter(prefix="/logs", tags=["Daily Logs"])

UPLOAD_DIR = Path(settings.UPLOAD_DIR)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.post("/{project_id}", status_code=201)
def create_log(
    project_id: int,
    log_date: date = Form(...),
    work_done: str = Form(..., min_length=1),
    progress: float = Form(..., ge=0, le=100),
    issues: str = Form(""),
    photo: UploadFile | None = File(None),
    user=Depends(get_current_user)
):
    check_project_access(
        project_id, user,
        ["engineer", "supervisor"]
    )

    photo_name = None
    photo_path = None

    if photo:
        extension = Path(photo.filename or "").suffix.lower()
        content = photo.file.read(5 * 1024 * 1024 + 1)

        if len(content) > 5 * 1024 * 1024:
            raise HTTPException(400, "Photo exceeds 5 MB")

        is_jpeg = content.startswith(b"\xff\xd8\xff")
        is_png = content.startswith(b"\x89PNG\r\n\x1a\n")

        if not (
            (extension in [".jpg", ".jpeg"] and is_jpeg)
            or (extension == ".png" and is_png)
        ):
            raise HTTPException(400, "Only JPG and PNG allowed")

        photo_name = uuid4().hex + extension
        photo_path = UPLOAD_DIR / photo_name

    try:
        with get_db() as db:
            with db.cursor() as cursor:
                cursor.execute(
                    """INSERT INTO daily_logs
                    (project_id, supervisor_id, date,
                    work_done, progress, issues, photo)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)""",
                    (
                        project_id,
                        user["id"],
                        log_date,
                        work_done,
                        progress,
                        issues,
                        photo_name
                    )
                )

                log_id = cursor.lastrowid

                if photo_path:
                    photo_path.write_bytes(content)

            db.commit()

    except pymysql.err.IntegrityError:
        if photo_path:
            photo_path.unlink(missing_ok=True)

        raise HTTPException(409, "Daily log already exists")

    except Exception:
        if photo_path:
            photo_path.unlink(missing_ok=True)
        raise

    return {
        "message": "Daily log submitted successfully",
        "log_id": log_id,
        "progress": progress
    }


@router.get("/{project_id}")
def view_logs(
    project_id: int,
    user=Depends(get_current_user)
):
    check_project_access(
        project_id, user,
        ["engineer", "supervisor", "owner"]
    )

    with get_db() as db:
        with db.cursor() as cursor:
            cursor.execute(
                """SELECT d.*, u.name AS submitted_by
                FROM daily_logs d
                JOIN users u ON d.supervisor_id = u.id
                WHERE d.project_id = %s
                ORDER BY d.date DESC""",
                (project_id,)
            )

            return cursor.fetchall()


@router.get("/photo/{log_id}")
def view_photo(
    log_id: int,
    user=Depends(get_current_user)
):
    with get_db() as db:
        with db.cursor() as cursor:
            cursor.execute(
                """SELECT project_id, photo
                FROM daily_logs WHERE id = %s""",
                (log_id,)
            )

            log = cursor.fetchone()

    if not log:
        raise HTTPException(404, "Log not found")

    check_project_access(
        log["project_id"], user,
        ["engineer", "supervisor", "owner"]
    )

    if not log["photo"]:
        raise HTTPException(404, "Photo not found")

    path = UPLOAD_DIR / Path(log["photo"]).name

    if not path.is_file():
        raise HTTPException(404, "Photo file not found")

    return FileResponse(path)
