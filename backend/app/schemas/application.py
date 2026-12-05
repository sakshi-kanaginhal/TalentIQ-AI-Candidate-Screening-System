from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime


class ApplicationCreate(BaseModel):
    job_id: int = Field(gt=0)
    candidate_id: int = Field(gt=0)
    match_score: Optional[float] = Field(default=None, ge=0, le=100)
    skill_gaps: list[str] = Field(default_factory=list)


class ApplicationStatusUpdate(BaseModel):
    status: Literal[
        "Pending",
        "Shortlisted",
        "Rejected",
        "Interview",
        "Hired"
    ]


class ApplicationResponse(BaseModel):
    id: int
    job_id: int
    candidate_id: int
    match_score: Optional[float] = None
    status: str
    skill_gaps: list[str] = []
    created_at: datetime