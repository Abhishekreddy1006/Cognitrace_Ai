from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field


class StudyRoomCreate(BaseModel):
    room_id: Optional[str] = Field(None, description="Custom unique Room ID or leave blank to auto-generate")
    name: str = Field(..., min_length=2, max_length=60, description="Room Name")
    subject: str = Field(..., min_length=2, max_length=50, description="Subject (e.g. DAA, ML, SE, System Design)")
    description: Optional[str] = Field("", max_length=250, description="Room description / study agenda")
    is_private: bool = Field(False, description="Whether the room requires a passcode")
    passcode: Optional[str] = Field(None, description="Passcode for private room")
    max_participants: int = Field(10, ge=2, le=30, description="Max participants limit")


class TimerState(BaseModel):
    duration_minutes: int = 25
    mode: str = "focus"  # focus, short_break, long_break
    status: str = "paused"  # running, paused, stopped
    seconds_remaining: int = 1500
    target_end_timestamp: Optional[float] = None


class StudyRoomResponse(BaseModel):
    room_id: str
    name: str
    subject: str
    description: str
    is_private: bool
    max_participants: int
    created_by: str
    created_by_name: str
    created_at: str
    active_participants_count: int = 0
    timer: TimerState
    completed_pomodoros: int = 0


class StudyRoomMessageItem(BaseModel):
    id: str
    room_id: str
    sender_id: str
    sender_name: str
    message: str
    type: str = "chat"  # chat, system, pomodoro, reaction
    timestamp: str


class LeaderboardItem(BaseModel):
    student_id: str
    student_name: str
    total_study_minutes: int
    completed_sessions: int
    status: str
    current_topic: str
