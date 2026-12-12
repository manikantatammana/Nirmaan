
from fastapi import APIRouter, Depends, HTTPException

from app.database import get_db
from app.routers.auth import get_current_user
from app.core.permissions import check_project_access
from app.schemas.material import MaterialCreate, TransactionCreate

router = APIRouter(
    prefix="/materials",
    tags=["Materials"]
)


@router.post("/{project_id}", status_code=201)
def add_material(
    project_id: int,
    data: MaterialCreate,
    user=Depends(get_current_user)
):
    check_project_access(project_id, user, ["engineer"])

    with get_db() as db:
        with db.cursor() as cursor:
            cursor.execute(
                """INSERT INTO materials
                (project_id, name, unit, unit_cost, reorder_level)
                VALUES (%s, %s, %s, %s, %s)""",
                (
                    project_id,
                    data.name,
                    data.unit,
                    data.unit_cost,
                    data.reorder_level
                )
            )
            material_id = cursor.lastrowid

        db.commit()

    return {
        "message": "Material added successfully",
        "material_id": material_id
    }


@router.get("/{project_id}")
def list_materials(
    project_id: int,
    user=Depends(get_current_user)
):
    check_project_access(
        project_id, user,
        ["engineer", "supervisor", "owner"]
    )

    columns = (
        "id, name, unit, stock, reorder_level"
        if user["role"] == "supervisor"
        else "*"
    )

    with get_db() as db:
        with db.cursor() as cursor:
            cursor.execute(
                f"""SELECT {columns} FROM materials
                WHERE project_id = %s""",
                (project_id,)
            )

            materials = cursor.fetchall()

    for material in materials:
        material["low_stock"] = (
            material["stock"] <= material["reorder_level"]
        )

    return materials


@router.post("/{material_id}/transactions", status_code=201)
def record_transaction(
    material_id: int,
    data: TransactionCreate,
    user=Depends(get_current_user)
):
    with get_db() as db:
        with db.cursor() as cursor:

            cursor.execute(
                """SELECT * FROM materials
                WHERE id = %s FOR UPDATE""",
                (material_id,)
            )

            material = cursor.fetchone()

            if not material:
                raise HTTPException(404, "Material not found")

            check_project_access(
                material["project_id"], user,
                ["engineer", "supervisor"]
            )

            stock = material["stock"]

            if data.type == "received":
                new_stock = stock + data.quantity
                cost = data.quantity * material["unit_cost"]

            else:
                if data.quantity > stock:
                    raise HTTPException(400, "Insufficient stock")

                new_stock = stock - data.quantity
                cost = 0

            cursor.execute(
                "UPDATE materials SET stock = %s WHERE id = %s",
                (new_stock, material_id)
            )

            cursor.execute(
                """INSERT INTO material_transactions
                (material_id, type, quantity, cost, date)
                VALUES (%s, %s, %s, %s, %s)""",
                (
                    material_id,
                    data.type,
                    data.quantity,
                    cost,
                    data.date
                )
            )

        db.commit()

    return {
        "message": "Transaction recorded successfully",
        "remaining_stock": new_stock,
        "low_stock": new_stock <= material["reorder_level"]
    }


@router.get("/{material_id}/transactions")
def view_transactions(
    material_id: int,
    user=Depends(get_current_user)
):
    with get_db() as db:
        with db.cursor() as cursor:

            cursor.execute(
                "SELECT project_id FROM materials WHERE id = %s",
                (material_id,)
            )

            material = cursor.fetchone()

            if not material:
                raise HTTPException(404, "Material not found")

            check_project_access(
                material["project_id"], user,
                ["engineer", "supervisor", "owner"]
            )

            columns = (
                "id, material_id, type, quantity, date"
                if user["role"] == "supervisor"
                else "*"
            )

            cursor.execute(
                f"""SELECT {columns} FROM material_transactions
                WHERE material_id = %s ORDER BY date DESC""",
                (material_id,)
            )

            return cursor.fetchall()
