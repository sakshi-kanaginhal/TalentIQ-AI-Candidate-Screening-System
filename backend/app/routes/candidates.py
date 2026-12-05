import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.candidate import Candidate
from app.models.user import User
from app.schemas.candidate import CandidateResponse
from app.core.dependencies import get_current_user

router = APIRouter(
    prefix="/candidates",
    tags=["Candidate Management"]
)


def parse_json_list(value):
    if not value:
        return []

    try:
        result = json.loads(value)
        return result if isinstance(result, list) else []
    except (json.JSONDecodeError, TypeError):
        return []


def format_candidate(candidate):
    return {
        "id": candidate.id,
        "full_name": candidate.full_name,
        "email": candidate.email,
        "phone": candidate.phone,
        "resume_filename": candidate.resume_filename,
        "skills": parse_json_list(candidate.skills),
        "education": parse_json_list(candidate.education),
        "experience_years": candidate.experience_years,
        "created_at": candidate.created_at
    }


@router.get("/", response_model=list[CandidateResponse])
def get_candidates(
    search: str = None,
    skill: str = None,
    education: str = None,
    min_experience: float = None,
    max_experience: float = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Candidate)

    if search:
        query = query.filter(
            Candidate.full_name.ilike(f"%{search}%")
            | Candidate.email.ilike(f"%{search}%")
        )

    if skill:
        query = query.filter(
            Candidate.skills.ilike(f"%{skill}%")
        )

    if education:
        query = query.filter(
            Candidate.education.ilike(f"%{education}%")
        )

    if min_experience is not None:
        query = query.filter(
            Candidate.experience_years >= min_experience
        )

    if max_experience is not None:
        query = query.filter(
            Candidate.experience_years <= max_experience
        )

    candidates = query.order_by(
        Candidate.created_at.desc()
    ).all()

    return [format_candidate(c) for c in candidates]


@router.get("/{candidate_id}", response_model=CandidateResponse)
def get_candidate(
    candidate_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    candidate = db.query(Candidate).filter(
        Candidate.id == candidate_id
    ).first()

    if not candidate:
        raise HTTPException(
            status_code=404,
            detail="Candidate not found"
        )

    return format_candidate(candidate)