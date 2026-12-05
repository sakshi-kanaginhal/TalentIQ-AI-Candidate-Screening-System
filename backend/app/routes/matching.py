import json
from fastapi import Query
from app.models.application import Application
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.job import Job
from app.models.candidate import Candidate
from app.models.user import User
from app.core.dependencies import get_current_user
from app.services.matching_engine import calculate_match_scores


router = APIRouter(
    prefix="/matching",
    tags=["AI Candidate Matching"]
)


@router.get("/jobs/{job_id}/candidates")
def match_candidates(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.created_by == current_user.id
    ).first()

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job not found"
        )

    candidates = db.query(Candidate).filter(
        Candidate.resume_text.isnot(None),
        Candidate.resume_text != ""
    ).all()

    if not candidates:
        return {
            "job_id": job.id,
            "job_title": job.title,
            "total_candidates": 0,
            "ranked_candidates": []
        }

    job_description = job.description or ""

    candidate_data = [
        {
            "id": candidate.id,
            "full_name": candidate.full_name,
            "resume_text": candidate.resume_text,
            "skills": candidate.skills,
            "experience_years": candidate.experience_years
        }
        for candidate in candidates
    ]

    try:
        results = calculate_match_scores(
            job_description=job_description,
            candidates=candidate_data,
            required_skills=job.required_skills or "",
            job_experience=job.experience
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    return {
        "job_id": job.id,
        "job_title": job.title,
        "total_candidates": len(results),
        "ranked_candidates": results
    }
@router.get("/jobs/{job_id}/compare")
def compare_candidates(
    job_id: int,
    candidate_ids: list[int] = Query(..., min_length=2, max_length=5),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if len(set(candidate_ids)) != len(candidate_ids):
        raise HTTPException(400, "Duplicate candidate IDs are not allowed")

    job = db.query(Job).filter(
        Job.id == job_id,
        Job.created_by == current_user.id
    ).first()

    if not job:
        raise HTTPException(404, "Job not found")

    candidates = db.query(Candidate).filter(
        Candidate.id.in_(candidate_ids)
    ).all()

    if len(candidates) != len(candidate_ids):
        raise HTTPException(404, "One or more candidates not found")

    candidate_data = [
        {
            "id": c.id,
            "full_name": c.full_name,
            "resume_text": c.resume_text or "",
            "skills": c.skills,
            "experience_years": c.experience_years
        }
        for c in candidates
    ]

    try:
        scores = calculate_match_scores(
            job_description=job.description or "",
            candidates=candidate_data,
            required_skills=job.required_skills or "",
            job_experience=job.experience
        )
    except ValueError as error:
        raise HTTPException(400, detail=str(error))

    applications = db.query(Application).filter(
        Application.job_id == job_id,
        Application.candidate_id.in_(candidate_ids)
    ).all()

    application_map = {
        a.candidate_id: a.status for a in applications
    }

    candidate_map = {c.id: c for c in candidates}

    comparison = []

    for result in scores:
        candidate = candidate_map[result["candidate_id"]]

        try:
            education = json.loads(candidate.education or "[]")
        except (json.JSONDecodeError, TypeError):
            education = []

        comparison.append({
            **result,
            "education": education,
            "application_status": application_map.get(
                candidate.id, "Not Applied"
            )
        })

    return {
        "job_id": job.id,
        "job_title": job.title,
        "compared_candidates": comparison
    }