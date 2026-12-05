
import json

from sqlalchemy.sql import func
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.application import Application
from app.models.candidate import Candidate
from app.models.job import Job
from app.models.user import User
from app.schemas.application import ApplicationStatusUpdate
from app.core.dependencies import (
    require_candidate,
    require_recruiter
)
from app.services.matching_engine import calculate_match_scores

router = APIRouter(
    prefix="/applications",
    tags=["Application Management"]
)


# 1. Candidate: Apply for a job with automatic AI matching
@router.post("/apply/{job_id}", status_code=status.HTTP_201_CREATED)
def apply_for_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_candidate)
):
    candidate = db.query(Candidate).filter(
        Candidate.user_id == current_user.id
    ).first()

    if not candidate or not candidate.resume_text:
        raise HTTPException(
            400,
            "Please upload your resume before applying"
        )

    job = db.query(Job).filter(Job.id == job_id).first()

    if not job:
        raise HTTPException(404, "Job not found")

    existing = db.query(Application).filter(
        Application.job_id == job_id,
        Application.candidate_id == candidate.id
    ).first()

    if existing:
        raise HTTPException(
            409,
            "You have already applied for this job"
        )

    candidate_data = [{
        "id": candidate.id,
        "full_name": candidate.full_name,
        "resume_text": candidate.resume_text,
        "skills": candidate.skills,
        "experience_years": candidate.experience_years
    }]

    try:
        results = calculate_match_scores(
            job_description=job.description or "",
            candidates=candidate_data,
            required_skills=job.required_skills or "",
            job_experience=job.experience
        )

        if not results:
            raise HTTPException(
                400,
                "Unable to calculate your AI match score"
            )

        match_result = results[0]

    except ValueError as error:
        raise HTTPException(400, detail=str(error))

    application = Application(
        job_id=job.id,
        candidate_id=candidate.id,
        match_score=match_result.get("match_score", 0.0),
        skill_gaps=json.dumps(
            match_result.get("missing_skills", [])
        ),
        status="Pending"
    )

    try:
        db.add(application)
        db.commit()
        db.refresh(application)

    except Exception:
        db.rollback()
        raise HTTPException(
            500,
            "Unable to save your application"
        )

    return {
        "message": "Application submitted successfully",
        "application_id": application.id,
        "job_id": job.id,
        "job_title": job.title,
        "match_score": application.match_score,
        "status": application.status,
        "skill_gaps": match_result.get("missing_skills", [])
    }


# 2. Candidate: View their own applications
@router.get("/my")
def get_my_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_candidate)
):
    candidate = db.query(Candidate).filter(
        Candidate.user_id == current_user.id
    ).first()

    if not candidate:
        return []

    results = (
        db.query(Application, Job)
        .join(Job, Application.job_id == Job.id)
        .filter(Application.candidate_id == candidate.id)
        .order_by(Application.created_at.desc())
        .all()
    )

    return [
        {
            "application_id": application.id,
            "job_id": job.id,
            "job_title": job.title,
            "location": job.location,
            "match_score": application.match_score,
            "status": application.status,
            "skill_gaps": json.loads(application.skill_gaps)
            if application.skill_gaps else [],
            "applied_at": application.created_at
        }
        for application, job in results
    ]


# 3. Recruiter: View applicants for their own job
@router.get("/job/{job_id}")
def get_job_applications(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter)
):
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.created_by == current_user.id
    ).first()

    if not job:
        raise HTTPException(404, "Job not found")

    results = (
        db.query(Application, Candidate)
        .join(Candidate, Application.candidate_id == Candidate.id)
        .filter(Application.job_id == job_id)
        .order_by(Application.match_score.desc())
        .all()
    )

    return [
        {
            "application_id": application.id,
            "candidate_id": candidate.id,
            "candidate_name": candidate.full_name,
            "candidate_email": candidate.email,
            "candidate_phone": candidate.phone,
            "resume_filename": candidate.resume_filename,
            "match_score": application.match_score,
            "status": application.status,
            "skill_gaps": json.loads(application.skill_gaps)
            if application.skill_gaps else []
        }
        for application, candidate in results
    ]


# 4. Recruiter: Update application status
@router.patch("/{application_id}/status")
def update_application_status(
    application_id: int,
    data: ApplicationStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter)
):
    application = (
        db.query(Application)
        .join(Job, Application.job_id == Job.id)
        .filter(
            Application.id == application_id,
            Job.created_by == current_user.id
        )
        .first()
    )

    if not application:
        raise HTTPException(404, "Application not found")

    application.status = data.status

    if data.status == "Hired":
        if application.hired_at is None:
            application.hired_at = func.now()
    else:
        application.hired_at = None

    db.commit()
    db.refresh(application)

    return {
        "message": "Application status updated successfully",
        "application_id": application.id,
        "status": application.status,
        "hired_at": application.hired_at
    }
