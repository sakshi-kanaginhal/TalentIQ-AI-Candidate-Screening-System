from pydantic import BaseModel, ConfigDict, Field
from typing import Optional


class JobCreate(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    description: str = Field(min_length=10)
    required_skills: Optional[str] = None
    location: Optional[str] = None
    experience: Optional[str] = None


class JobUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=150)
    description: Optional[str] = Field(default=None, min_length=10)
    required_skills: Optional[str] = None
    location: Optional[str] = None
    experience: Optional[str] = None


class JobResponse(BaseModel):
    id: int
    title: str
    description: str
    required_skills: Optional[str] = None
    location: Optional[str] = None
    experience: Optional[str] = None
    created_by: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)