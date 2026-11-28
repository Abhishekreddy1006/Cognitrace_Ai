from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class DefinitionItem(BaseModel):
    term: str = Field(..., description="Key technical or conceptual term")
    definition: str = Field(..., description="Textbook-style clear academic definition")
    significance: Optional[str] = Field(None, description="Why this term is important in the domain")

class ComponentItem(BaseModel):
    name: str = Field(..., description="Component or concept name")
    function: str = Field(..., description="Primary role or mechanism")
    details: Optional[str] = Field(None, description="Key characteristics or attributes")

class EquationItem(BaseModel):
    formula: str = Field(..., description="LaTeX mathematical expression or algorithmic rule")
    description: str = Field(..., description="Explanation of what the equation calculates")
    variables: Dict[str, str] = Field(default_factory=dict, description="Mapping of variable symbols to explanations")

class SmartNoteSection(BaseModel):
    section_number: str = Field(..., description="Section identifier e.g. '1.1', '1.2'")
    title: str = Field(..., description="Academic section title")
    concept_name: Optional[str] = Field(None, description="Mapped syllabus concept name")
    timestamp_start: Optional[str] = Field(None, description="Transcript start time e.g. '00:15'")
    timestamp_end: Optional[str] = Field(None, description="Transcript end time e.g. '02:40'")
    explanation: str = Field(..., description="Deep, textbook-grade academic explanation")
    definitions: List[DefinitionItem] = Field(default_factory=list, description="Highlighted core definitions")
    components_table: List[ComponentItem] = Field(default_factory=list, description="Structured components or comparison table")
    equations: List[EquationItem] = Field(default_factory=list, description="Mathematical or formal definitions")
    examples: List[str] = Field(default_factory=list, description="Practical or worked domain examples")
    diagram_type: Optional[str] = Field("mermaid", description="Type of diagram (mermaid/flowchart/svg)")
    diagram_code: Optional[str] = Field(None, description="Mermaid syntax diagram code")

class SmartNotesModel(BaseModel):
    course_id: str = Field(..., description="Associated Course ID")
    course_name: str = Field(..., description="Course name / topic")
    subject: Optional[str] = Field(None, description="Course subject e.g. Software Engineering, AI")
    unit_title: str = Field(..., description="Unit or Chapter Header e.g. 'UNIT 1: INTRODUCTION TO SOFTWARE ENGINEERING'")
    subtitle: str = Field("Study Notes · Concept-wise Learning Material", description="Subheading")
    sections: List[SmartNoteSection] = Field(default_factory=list, description="Complete sequence of topic-wise sections")
    quick_revision: List[str] = Field(default_factory=list, description="Bullet-point summary of core takeaways for quick revision")
    summary: Optional[str] = Field(None, description="Executive academic summary")
    concept_coverage: List[str] = Field(default_factory=list, description="List of syllabus concepts verified and covered")
    model_used: str = Field("Claude / Academic Knowledge Engine", description="Generation engine model")
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    version: str = "2.0"
