from fastapi import APIRouter, Depends

from app.database import get_db
from app.routers.auth import get_current_user
from app.core.permissions import check_project_access
from app.services.progress_service import calculate_planned_progress

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


@router.get("/{project_id}")
def get_dashboard(
    project_id: int,
    user=Depends(get_current_user)
):

    # Check user permissions

    check_project_access(
        project_id,
        user,
        ["engineer", "owner"]
    )

    with get_db() as db:
        with db.cursor() as cursor:

            # 1. Project information

            cursor.execute(
                "SELECT * FROM projects WHERE id = %s",
                (project_id,)
            )

            project = cursor.fetchone()

            # 2. Calculated labour expenses

            cursor.execute(
                """
                SELECT COALESCE(SUM(a.labour_cost), 0) AS total
                FROM attendance a
                JOIN workers w ON a.worker_id = w.id
                WHERE w.project_id = %s
                """,
                (project_id,)
            )

            labour_cost = cursor.fetchone()["total"]

            # 3. Pending labour expenses

            cursor.execute(
                """
                SELECT COUNT(*) AS pending_count
                FROM attendance a
                JOIN workers w ON a.worker_id = w.id
                WHERE w.project_id = %s
                AND a.status = 'present'
                AND a.labour_cost IS NULL
                """,
                (project_id,)
            )

            pending_count = cursor.fetchone()["pending_count"]

            # 4. Material expenses

            cursor.execute(
                """
                SELECT COALESCE(SUM(mt.cost), 0) AS total
                FROM material_transactions mt
                JOIN materials m ON mt.material_id = m.id
                WHERE m.project_id = %s
                AND mt.type = 'received'
                """,
                (project_id,)
            )

            material_cost = cursor.fetchone()["total"]

            # 5. Actual construction progress

            cursor.execute(
                """
                SELECT progress
                FROM daily_logs
                WHERE project_id = %s
                ORDER BY date DESC, id DESC
                LIMIT 1
                """,
                (project_id,)
            )

            latest_log = cursor.fetchone()

            actual_progress = (
                float(latest_log["progress"])
                if latest_log else 0
            )

            # 6. Low-stock materials

            cursor.execute(
                """
                SELECT name, stock, unit, reorder_level
                FROM materials
                WHERE project_id = %s
                AND stock <= reorder_level
                """,
                (project_id,)
            )

            low_stock_materials = cursor.fetchall()

            # 7. Project milestones

            cursor.execute(
                """
                SELECT target_date, target_progress
                FROM milestones
                WHERE project_id = %s
                ORDER BY target_date
                """,
                (project_id,)
            )

            milestones = cursor.fetchall()

    # 8. Financial calculations

    budget = project["budget"]

    total_expenses = labour_cost + material_cost

    remaining_budget = budget - total_expenses

    spending_percentage = float(
        (total_expenses / budget) * 100
    ) if budget > 0 else 0

    # 9. Planned construction progress

    planned_progress = float(
        calculate_planned_progress(project, milestones)
    )

    target_method = (
        "milestone" if milestones else "time_based"
    )

    # 10. Schedule status

    if actual_progress > planned_progress:
        schedule_status = "ahead"

    elif actual_progress < planned_progress:
        schedule_status = "behind"

    else:
        schedule_status = "on_track"

    # 11. Automatic project warnings

    warnings = []

    # Pending wage warning

    if pending_count > 0:
        warnings.append(
            f"{pending_count} attendance record(s) have "
            "pending wages. Labour expenses are incomplete."
        )

    # Schedule delay warning

    if planned_progress - actual_progress > 10:
        warnings.append(
            "Project is significantly behind schedule."
        )

    # Budget warnings

    if total_expenses > budget:
        warnings.append(
            "Project expenses have exceeded the budget."
        )

    elif spending_percentage > actual_progress:
        warnings.append(
            "Budget spending is higher than construction progress. "
            "Possible cost overrun."
        )

    # Material stock warnings

    for material in low_stock_materials:
        warnings.append(
            f"Low stock: {material['name']} - "
            f"{material['stock']} {material['unit']} remaining."
        )

    # 12. Return dashboard information

    return {
        "project_name": project["name"],
        "budget": budget,
        "labour_cost": labour_cost,
        "material_cost": material_cost,
        "total_expenses": total_expenses,
        "remaining_budget": remaining_budget,
        "actual_progress": actual_progress,
        "planned_progress": round(planned_progress, 2),
        "target_method": target_method,
        "schedule_status": schedule_status,
        "spending_percentage": round(spending_percentage, 2),
        "pending_wage_records": pending_count,
        "expenses_complete": pending_count == 0,
        "low_stock_materials": low_stock_materials,
        "warnings": warnings
    }