from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime


class CandidateResponse(BaseModel):
    id: int
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    resume_filename: Optional[str] = None
    skills: list[str] = []
    education: list[str] = []
    experience_years: Optional[float] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)