from datetime import date
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from app.database import get_db
from app.routers.auth import get_current_user
from app.core.permissions import check_project_access

router = APIRouter(prefix="/milestones", tags=["Milestones"])


class MilestoneCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    target_date: date
    target_progress: Decimal = Field(gt=0, le=100, decimal_places=2)


def validate_target(cursor, project, data, exclude_id=None):
    if not project["start_date"] < data.target_date <= project["end_date"]:
        raise HTTPException(400, "Target date must be after project start and within project end")
    if data.target_date == project["end_date"] and data.target_progress != 100:
        raise HTTPException(400, "Final target must be 100%")
    cursor.execute("SELECT * FROM milestones WHERE project_id = %s", (project["id"],))
    for item in cursor.fetchall():
        if item["id"] == exclude_id:
            continue
        if item["target_date"] == data.target_date:
            raise HTTPException(409, "A milestone already exists for this date")
        if (item["target_date"] < data.target_date and item["target_progress"] >= data.target_progress) or (item["target_date"] > data.target_date and item["target_progress"] <= data.target_progress):
            raise HTTPException(400, "Target progress must increase chronologically")


def lock_project(cursor, project_id):
    cursor.execute("SELECT * FROM projects WHERE id = %s FOR UPDATE", (project_id,))
    project = cursor.fetchone()
    if not project:
        raise HTTPException(404, "Project not found")
    return project


@router.get("/{project_id}")
def list_milestones(project_id: int, user=Depends(get_current_user)):
    check_project_access(project_id, user, ["engineer", "supervisor", "owner"])
    with get_db() as db:
        with db.cursor() as cursor:
            cursor.execute("SELECT * FROM milestones WHERE project_id = %s ORDER BY target_date", (project_id,))
            return cursor.fetchall()


@router.post("/{project_id}", status_code=201)
def create_milestone(project_id: int, data: MilestoneCreate, user=Depends(get_current_user)):
    check_project_access(project_id, user, ["engineer"])
    with get_db() as db:
        with db.cursor() as cursor:
            project = lock_project(cursor, project_id)
            validate_target(cursor, project, data)
            cursor.execute("INSERT INTO milestones (project_id, name, target_date, target_progress) VALUES (%s, %s, %s, %s)", (project_id, data.name, data.target_date, data.target_progress))
            milestone_id = cursor.lastrowid
        db.commit()
    return {"message": "Milestone created successfully", "milestone_id": milestone_id}


@router.put("/{project_id}/items/{milestone_id}")
def update_milestone(project_id: int, milestone_id: int, data: MilestoneCreate, user=Depends(get_current_user)):
    check_project_access(project_id, user, ["engineer"])
    with get_db() as db:
        with db.cursor() as cursor:
            project = lock_project(cursor, project_id)
            cursor.execute("SELECT id FROM milestones WHERE id = %s AND project_id = %s", (milestone_id, project_id))
            if not cursor.fetchone():
                raise HTTPException(404, "Milestone not found")
            validate_target(cursor, project, data, milestone_id)
            cursor.execute("UPDATE milestones SET name = %s, target_date = %s, target_progress = %s WHERE id = %s AND project_id = %s", (data.name, data.target_date, data.target_progress, milestone_id, project_id))
        db.commit()
    return {"message": "Milestone updated successfully"}


@router.delete("/{project_id}/items/{milestone_id}")
def delete_milestone(project_id: int, milestone_id: int, user=Depends(get_current_user)):
    check_project_access(project_id, user, ["engineer"])
    with get_db() as db:
        with db.cursor() as cursor:
            lock_project(cursor, project_id)
            cursor.execute("DELETE FROM milestones WHERE id = %s AND project_id = %s", (milestone_id, project_id))
            if cursor.rowcount == 0:
                raise HTTPException(404, "Milestone not found")
        db.commit()
    return {"message": "Milestone deleted successfully"}
