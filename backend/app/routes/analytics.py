from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.job import Job
from app.models.candidate import Candidate
from app.models.application import Application
from app.models.user import User
from app.core.dependencies import get_current_user

router = APIRouter(
    prefix="/analytics",
    tags=["Recruitment Analytics"]
)


@router.get("/overview")
def recruitment_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total_jobs = db.query(Job).filter(
        Job.created_by == current_user.id
    ).count()

    total_applications = (
        db.query(Application)
        .join(Job, Application.job_id == Job.id)
        .filter(Job.created_by == current_user.id)
        .count()
    )

    total_candidates = db.query(Candidate).count()

    average_match_score = (
        db.query(func.avg(Application.match_score))
        .join(Job, Application.job_id == Job.id)
        .filter(
            Job.created_by == current_user.id,
            Application.match_score.isnot(None)
        )
        .scalar()
    )

    return {
        "total_jobs": total_jobs,
        "total_candidates": total_candidates,
        "total_applications": total_applications,
        "average_match_score": round(average_match_score or 0, 2)
    }
@router.get("/recruitment-funnel")
def recruitment_funnel(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    statuses = ["Pending", "Shortlisted", "Interview", "Hired", "Rejected"]

    funnel = {}

    for status in statuses:
        count = (
            db.query(Application)
            .join(Job, Application.job_id == Job.id)
            .filter(
                Job.created_by == current_user.id,
                Application.status == status
            )
            .count()
        )

        funnel[status] = count

    return {
        "recruitment_funnel": funnel
    }
@router.get("/time-to-hire")
def time_to_hire(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    results = (
        db.query(
            func.avg(
                func.extract(
                    "epoch",
                    Application.hired_at - Application.created_at
                ) / 86400
            )
        )
        .join(Job, Application.job_id == Job.id)
        .filter(
            Job.created_by == current_user.id,
            Application.status == "Hired",
            Application.hired_at.isnot(None)
        )
        .scalar()
    )

    return {
        "average_time_to_hire_days": round(float(results or 0), 2),
        "total_hired_applications": (
            db.query(Application)
            .join(Job, Application.job_id == Job.id)
            .filter(
                Job.created_by == current_user.id,
                Application.status == "Hired",
                Application.hired_at.isnot(None)
            )
            .count()
        )
    }
@router.get("/sourcing")
def candidate_sourcing_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    results = (
        db.query(
            Candidate.source,
            func.count(func.distinct(Candidate.id))
        )
        .join(Application, Candidate.id == Application.candidate_id)
        .join(Job, Application.job_id == Job.id)
        .filter(Job.created_by == current_user.id)
        .group_by(Candidate.source)
        .all()
    )

    return {
        "candidate_sources": {
            source or "Unknown": count
            for source, count in results
        }
    }