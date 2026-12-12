from fastapi import APIRouter, Depends, HTTPException
from datetime import date

from app.database import get_db
from app.routers.auth import get_current_user
from app.core.permissions import check_project_access

from app.schemas.worker import (
    WorkerCreate,
    WorkerUpdate,
    WageUpdate,
    WorkerRemove
)

router = APIRouter(
    prefix="/workers",
    tags=["Workers"]
)


def get_worker(cursor, worker_id):
    cursor.execute(
        "SELECT * FROM workers WHERE id = %s FOR UPDATE",
        (worker_id,)
    )

    worker = cursor.fetchone()

    if not worker:
        raise HTTPException(404, "Worker not found")

    return worker


# ADD WORKER

@router.post("/{project_id}", status_code=201)
def add_worker(
    project_id: int,
    data: WorkerCreate,
    user=Depends(get_current_user)
):
    check_project_access(
        project_id, user, ["engineer", "supervisor"]
    )

    if user["role"] == "supervisor" and data.daily_wage is not None:
        raise HTTPException(403, "Only engineers can assign wages")

    if data.joining_date > date.today():
        raise HTTPException(400, "Joining date cannot be in the future")

    with get_db() as db:
        with db.cursor() as cursor:

            cursor.execute(
                """
                INSERT INTO workers
                (project_id, name, trade, daily_wage, joining_date)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (
                    project_id,
                    data.name,
                    data.trade,
                    data.daily_wage,
                    data.joining_date
                )
            )

            worker_id = cursor.lastrowid

        db.commit()

    return {
        "message": "Worker added successfully",
        "worker_id": worker_id
    }


# VIEW WORKERS

@router.get("/{project_id}")
def list_workers(
    project_id: int,
    user=Depends(get_current_user)
):
    check_project_access(
        project_id, user,
        ["engineer", "supervisor", "owner"]
    )

    with get_db() as db:
        with db.cursor() as cursor:

            if user["role"] == "supervisor":

                cursor.execute(
                    """
                    SELECT id, project_id, name, trade,
                    joining_date, is_active,
                    removed_at, removal_reason
                    FROM workers
                    WHERE project_id = %s
                    ORDER BY is_active DESC, name
                    """,
                    (project_id,)
                )

            else:

                cursor.execute(
                    """
                    SELECT * FROM workers
                    WHERE project_id = %s
                    ORDER BY is_active DESC, name
                    """,
                    (project_id,)
                )

            return cursor.fetchall()


# EDIT BASIC DETAILS

@router.put("/items/{worker_id}")
def update_worker(
    worker_id: int,
    data: WorkerUpdate,
    user=Depends(get_current_user)
):
    with get_db() as db:
        with db.cursor() as cursor:

            worker = get_worker(cursor, worker_id)

            check_project_access(
                worker["project_id"],
                user,
                ["engineer", "supervisor"]
            )

            if not worker["is_active"]:
                raise HTTPException(400, "Worker is inactive")

            cursor.execute(
                """
                UPDATE workers
                SET name = %s, trade = %s
                WHERE id = %s
                """,
                (data.name, data.trade, worker_id)
            )

        db.commit()

    return {"message": "Worker updated successfully"}


# ASSIGN OR UPDATE WAGE

@router.put("/items/{worker_id}/wage")
def update_wage(
    worker_id: int,
    data: WageUpdate,
    user=Depends(get_current_user)
):
    with get_db() as db:
        with db.cursor() as cursor:

            worker = get_worker(cursor, worker_id)

            check_project_access(
                worker["project_id"], user, ["engineer"]
            )

            cursor.execute(
                """
                UPDATE workers
                SET daily_wage = %s
                WHERE id = %s
                """,
                (data.daily_wage, worker_id)
            )

            cursor.execute(
                """
                UPDATE attendance
                SET labour_cost = %s
                WHERE worker_id = %s
                AND status = 'present'
                AND labour_cost IS NULL
                """,
                (data.daily_wage, worker_id)
            )

            updated_records = cursor.rowcount

        db.commit()

    return {
        "message": "Wage updated successfully",
        "pending_records_calculated": updated_records
    }


# REMOVE WORKER (SOFT DELETE)

@router.patch("/items/{worker_id}/deactivate")
def deactivate_worker(
    worker_id: int,
    data: WorkerRemove,
    user=Depends(get_current_user)
):
    with get_db() as db:
        with db.cursor() as cursor:

            worker = get_worker(cursor, worker_id)

            check_project_access(
                worker["project_id"],
                user,
                ["engineer", "supervisor"]
            )

            if not worker["is_active"]:
                raise HTTPException(400, "Worker already removed")

            cursor.execute(
                """
                UPDATE workers
                SET is_active = FALSE,
                    removed_at = NOW(),
                    removal_reason = %s
                WHERE id = %s
                """,
                (data.reason, worker_id)
            )

        db.commit()

    return {"message": "Worker removed successfully"}


# RESTORE WORKER

@router.patch("/items/{worker_id}/restore")
def restore_worker(
    worker_id: int,
    user=Depends(get_current_user)
):
    with get_db() as db:
        with db.cursor() as cursor:

            worker = get_worker(cursor, worker_id)

            check_project_access(
                worker["project_id"], user, ["engineer"]
            )

            cursor.execute(
                """
                UPDATE workers
                SET is_active = TRUE,
                    removed_at = NULL,
                    removal_reason = NULL
                WHERE id = %s
                """,
                (worker_id,)
            )

        db.commit()

    return {"message": "Worker restored successfully"}