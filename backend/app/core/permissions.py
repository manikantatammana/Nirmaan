from fastapi import HTTPException
from app.database import get_db


def check_project_access(project_id, user, roles):

    if user["role"] not in roles:
        raise HTTPException(403, "Access denied")

    with get_db() as db:
        with db.cursor() as cursor:

            if user["role"] == "engineer":
                cursor.execute(
                    """SELECT id FROM projects
                    WHERE id = %s AND engineer_id = %s""",
                    (project_id, user["id"])
                )

            else:
                cursor.execute(
                    """SELECT project_id FROM project_members
                    WHERE project_id = %s AND user_id = %s""",
                    (project_id, user["id"])
                )

            if not cursor.fetchone():
                raise HTTPException(403, "Project access denied")