from fastapi import APIRouter, Depends, HTTPException
from datetime import date
import pymysql

from app.database import get_db
from app.routers.auth import get_current_user
from app.core.permissions import check_project_access
from app.schemas.worker import AttendanceCreate

router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"]
)


# MARK ATTENDANCE

@router.post("/{worker_id}", status_code=201)
def mark_attendance(
    worker_id: int,
    data: AttendanceCreate,
    user=Depends(get_current_user)
):
    if data.date > date.today():
        raise HTTPException(400, "Future attendance is not allowed")

    try:
        with get_db() as db:
            with db.cursor() as cursor:

                cursor.execute(
                    """
                    SELECT * FROM workers
                    WHERE id = %s FOR UPDATE
                    """,
                    (worker_id,)
                )

                worker = cursor.fetchone()

                if not worker:
                    raise HTTPException(404, "Worker not found")

                check_project_access(
                    worker["project_id"],
                    user,
                    ["engineer", "supervisor"]
                )

                if not worker["is_active"]:
                    raise HTTPException(400, "Worker is inactive")

                if (
                    worker["joining_date"]
                    and data.date < worker["joining_date"]
                ):
                    raise HTTPException(
                        400, "Attendance cannot precede joining date"
                    )

                labour_cost = (
                    worker["daily_wage"]
                    if data.status == "present"
                    else 0
                )

                cursor.execute(
                    """
                    INSERT INTO attendance
                    (worker_id, date, status, labour_cost)
                    VALUES (%s, %s, %s, %s)
                    """,
                    (
                        worker_id,
                        data.date,
                        data.status,
                        labour_cost
                    )
                )

            db.commit()

    except pymysql.err.IntegrityError as error:

        if error.args[0] == 1062:
            raise HTTPException(
                409, "Attendance already marked for this date"
            )

        raise

    return {"message": "Attendance saved successfully"}


# VIEW ATTENDANCE

@router.get("/{project_id}")
def list_attendance(
    project_id: int,
    user=Depends(get_current_user)
):
    check_project_access(
        project_id,
        user,
        ["engineer", "supervisor", "owner"]
    )

    with get_db() as db:
        with db.cursor() as cursor:

            if user["role"] == "supervisor":

                cursor.execute(
                    """
                    SELECT a.id, a.worker_id, a.date,
                    a.status, w.name
                    FROM attendance a
                    JOIN workers w ON a.worker_id = w.id
                    WHERE w.project_id = %s
                    ORDER BY a.date DESC
                    """,
                    (project_id,)
                )

            else:

                cursor.execute(
                    """
                    SELECT a.*, w.name
                    FROM attendance a
                    JOIN workers w ON a.worker_id = w.id
                    WHERE w.project_id = %s
                    ORDER BY a.date DESC
                    """,
                    (project_id,)
                )

            return cursor.fetchall()