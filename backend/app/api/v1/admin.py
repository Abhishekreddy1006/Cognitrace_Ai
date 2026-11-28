from fastapi import APIRouter, Depends
from app.api.deps import require_role
from app.db.mongodb import get_database

router = APIRouter()

@router.get("/stats")
async def get_admin_system_stats(
    current_admin: dict = Depends(require_role(["admin"]))
):
    """
    Retrieve real aggregate database counts from teacher/student/course/interaction datasets
    for Admin dashboard and Live Performance Metrics.
    """
    db = await get_database()
    
    students_count = await db.students.count_documents({})
    teachers_count = await db.teachers.count_documents({})
    courses_count = await db.courses.count_documents({})
    events_count = await db.interaction_events.count_documents({})
    sessions_count = await db.quiz_sessions.count_documents({})
    
    # Count unique concepts extracted across courses
    try:
        concepts = await db.concepts.distinct("name")
        concepts_count = len(concepts)
    except Exception:
        concepts_count = await db.concepts.count_documents({})
        
    return {
        "students": students_count,
        "teachers": teachers_count,
        "courses": courses_count,
        "events": events_count,
        "sessions": sessions_count,
        "concepts": concepts_count
    }
