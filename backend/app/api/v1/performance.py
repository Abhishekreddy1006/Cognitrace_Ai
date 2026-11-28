from fastapi import APIRouter, Depends, HTTPException, status
from app.api.deps import require_role
from app.services.performance_service import PerformanceService

router = APIRouter()


@router.get("/student/performance")
async def get_my_performance_sheet(
    current_student: dict = Depends(require_role(["student"]))
):
    """
    Retrieve comprehensive Day 1 to Today performance metrics, trajectory growth,
    interactive charts, and detailed evaluation sheet for the authenticated student.
    """
    student_id = current_student.get("identifier")
    if not student_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student identifier missing from authentication session."
        )

    data = await PerformanceService.get_student_performance(student_id)
    return data


@router.get("/teacher/students/{student_id}/performance")
async def get_student_performance_for_teacher(
    student_id: str,
    current_user: dict = Depends(require_role(["teacher", "admin"]))
):
    """
    Retrieve comprehensive Day 1 to Today performance sheet for a specific student.
    Accessible to teachers and administrators.
    """
    if not student_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student ID is required."
        )

    data = await PerformanceService.get_student_performance(student_id)
    return data
