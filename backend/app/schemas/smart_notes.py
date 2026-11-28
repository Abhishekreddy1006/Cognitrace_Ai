from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

from app.models.smart_notes import (
    DefinitionItem,
    ComponentItem,
    EquationItem,
    SmartNoteSection,
    SmartNotesModel
)

class GenerateNotesRequest(BaseModel):
    force_regenerate: bool = Field(False, description="Whether to re-run generation even if cached notes exist")

class SmartNotesResponse(BaseModel):
    success: bool = True
    exists: bool = True
    course_id: str
    course_name: str
    subject: Optional[str] = None
    unit_title: str
    subtitle: str = "Study Notes · Concept-wise Learning Material"
    sections: List[SmartNoteSection] = []
    quick_revision: List[str] = []
    summary: Optional[str] = None
    concept_coverage: List[str] = []
    model_used: str = "Claude / Academic Knowledge Engine"
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    message: Optional[str] = None
