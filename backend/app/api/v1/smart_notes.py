import logging
from fastapi import APIRouter, Depends, HTTPException, status
from typing import Optional

from app.api.deps import get_current_user
from app.services.smart_notes_service import SmartNotesService
from app.schemas.smart_notes import GenerateNotesRequest, SmartNotesResponse

logger = logging.getLogger("cognitrace.smart_notes_api")

router = APIRouter()


@router.get("/courses/{course_id}/notes", response_model=SmartNotesResponse)
async def get_course_smart_notes(
    course_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Fetch existing teacher-quality AI smart notes for the given course.
    Returns exists=False if notes haven't been generated yet.
    """
    try:
        result = await SmartNotesService.get_or_generate_notes(
            course_id=course_id,
            force_regenerate=False
        )
        return result
    except Exception as e:
        logger.error(f"Error fetching smart notes for course {course_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve notes: {str(e)}"
        )


@router.post("/courses/{course_id}/notes/generate", response_model=SmartNotesResponse)
async def generate_course_smart_notes(
    course_id: str,
    req: Optional[GenerateNotesRequest] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Generate or regenerate teacher-quality AI smart notes from existing Faster-Whisper transcripts,
    concept mappings, and Claude/Gemini API without re-transcribing.
    """
    force = req.force_regenerate if req else True
    try:
        result = await SmartNotesService.get_or_generate_notes(
            course_id=course_id,
            force_regenerate=force
        )
        return result
    except Exception as e:
        logger.error(f"Error generating smart notes for course {course_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate smart notes: {str(e)}"
        )
