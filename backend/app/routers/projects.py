from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
import pymysql

from app.database import get_db
from app.routers.auth import get_current_user
from app.core.security import hash_password
from app.schemas.project import ProjectCreate, MemberCreate

router = APIRouter(prefix="/projects", tags=["Projects"])


class MemberAssign(BaseModel):
    username: str = Field(min_length=3, max_length=100)


def require_engineer(user=Depends(get_current_user)):
    if user["role"] != "engineer":
        raise HTTPException(403, "Engineer access required")
    return user


def check_owned_project(cursor, project_id, engineer_id):
    cursor.execute(
        "SELECT id FROM projects WHERE id = %s AND engineer_id = %s",
        (project_id, engineer_id)
    )
    if not cursor.fetchone():
        raise HTTPException(404, "Project not found")


@router.post("/", status_code=201)
def create_project(data: ProjectCreate, user=Depends(require_engineer)):
    if data.end_date < data.start_date:
        raise HTTPException(400, "Invalid project dates")
    with get_db() as db:
        with db.cursor() as cursor:
            cursor.execute(
                """INSERT INTO projects
                (name, location, budget, start_date, end_date, engineer_id)
                VALUES (%s, %s, %s, %s, %s, %s)""",
                (data.name, data.location, data.budget, data.start_date,
                 data.end_date, user["id"])
            )
            project_id = cursor.lastrowid
        db.commit()
    return {"message": "Project created successfully", "project_id": project_id}


@router.get("/")
def list_projects(user=Depends(get_current_user)):
    with get_db() as db:
        with db.cursor() as cursor:
            if user["role"] == "engineer":
                cursor.execute(
                    "SELECT * FROM projects WHERE engineer_id = %s",
                    (user["id"],)
                )
            else:
                columns = (
                    "p.id, p.name, p.location, p.start_date, p.end_date"
                    if user["role"] == "supervisor" else "p.*"
                )
                cursor.execute(
                    f"""SELECT {columns} FROM projects p
                    JOIN project_members pm ON p.id = pm.project_id
                    WHERE pm.user_id = %s""", (user["id"],)
                )
            return cursor.fetchall()


@router.post("/{project_id}/members", status_code=201)
def create_member(project_id: int, data: MemberCreate,
                  user=Depends(require_engineer)):
    try:
        with get_db() as db:
            with db.cursor() as cursor:
                check_owned_project(cursor, project_id, user["id"])
                cursor.execute(
                    """INSERT INTO users (name, username, password_hash, role)
                    VALUES (%s, %s, %s, %s)""",
                    (data.name, data.username, hash_password(data.password), data.role)
                )
                member_id = cursor.lastrowid
                cursor.execute(
                    "INSERT INTO project_members (project_id, user_id) VALUES (%s, %s)",
                    (project_id, member_id)
                )
            db.commit()
    except pymysql.err.IntegrityError:
        raise HTTPException(409, "Username already exists")
    return {"message": "Member created successfully", "user_id": member_id,
            "role": data.role}


@router.get("/{project_id}/members")
def list_members(project_id: int, user=Depends(require_engineer)):
    with get_db() as db:
        with db.cursor() as cursor:
            check_owned_project(cursor, project_id, user["id"])
            cursor.execute(
                """SELECT u.id, u.name, u.username, u.role
                FROM users u JOIN project_members pm ON u.id = pm.user_id
                WHERE pm.project_id = %s ORDER BY u.role, u.name""",
                (project_id,)
            )
            return cursor.fetchall()


@router.post("/{project_id}/members/assign", status_code=201)
def assign_member(project_id: int, data: MemberAssign,
                  user=Depends(require_engineer)):
    try:
        with get_db() as db:
            with db.cursor() as cursor:
                check_owned_project(cursor, project_id, user["id"])
                cursor.execute(
                    """SELECT DISTINCT u.id, u.role FROM users u
                    JOIN project_members pm ON u.id = pm.user_id
                    JOIN projects p ON p.id = pm.project_id
                    WHERE u.username = %s AND p.engineer_id = %s
                    AND u.role IN ('supervisor', 'owner')""",
                    (data.username, user["id"])
                )
                member = cursor.fetchone()
                if not member:
                    raise HTTPException(404, "Eligible member not found")
                cursor.execute(
                    "INSERT INTO project_members (project_id, user_id) VALUES (%s, %s)",
                    (project_id, member["id"])
                )
            db.commit()
    except pymysql.err.IntegrityError:
        raise HTTPException(409, "Member is already assigned to this project")
    return {"message": "Member assigned successfully", "user_id": member["id"],
            "role": member["role"]}


@router.delete("/{project_id}/members/{member_id}")
def remove_member(project_id: int, member_id: int,
                  user=Depends(require_engineer)):
    with get_db() as db:
        with db.cursor() as cursor:
            check_owned_project(cursor, project_id, user["id"])
            cursor.execute(
                "DELETE FROM project_members WHERE project_id = %s AND user_id = %s",
                (project_id, member_id)
            )
            if cursor.rowcount == 0:
                raise HTTPException(404, "Member not assigned to this project")
        db.commit()
    return {"message": "Project access removed successfully"}
