import json

from sqlalchemy.orm import Session
from sqlalchemy import func

from collections import Counter

from app.models.job import Job
from app.models.candidate import Candidate
from app.models.application import Application


def get_recruiter_overview(db: Session, user_id: int):
    jobs = db.query(Job).filter(
        Job.created_by == user_id
    ).all()

    job_ids = [job.id for job in jobs]

    if not job_ids:
        return {
            "total_jobs": 0,
            "total_applications": 0,
            "average_match_score": 0
        }

    applications = db.query(Application).filter(
        Application.job_id.in_(job_ids)
    )

    total = applications.count()

    average_score = db.query(
        func.avg(Application.match_score)
    ).filter(
        Application.job_id.in_(job_ids)
    ).scalar()

    return {
        "total_jobs": len(jobs),
        "total_applications": total,
        "average_match_score": round(average_score or 0, 2)
    }


def get_recruiter_jobs(db: Session, user_id: int):
    jobs = db.query(Job).filter(
        Job.created_by == user_id
    ).all()

    return [
        {
            "job_id": job.id,
            "title": job.title,
            "location": job.location,
            "required_skills": job.required_skills,
            "experience": job.experience
        }
        for job in jobs
    ]


def get_job_candidates(db: Session, user_id: int, job_id: int):
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.created_by == user_id
    ).first()

    if not job:
        return {"error": "Job not found or access denied."}

    results = db.query(
        Candidate.full_name,
        Application.match_score,
        Application.status,
        Application.skill_gaps
    ).join(
        Application,
        Application.candidate_id == Candidate.id
    ).filter(
        Application.job_id == job_id
    ).order_by(
        Application.match_score.desc()
    ).all()

    return [
        {
            "candidate_name": row.full_name,
            "match_score": round(row.match_score or 0, 2),
            "status": row.status,
            "skill_gaps": safe_parse_skill_gaps(row.skill_gaps)
        }
        for row in results
    ]


def get_candidate_applications(db: Session, user_id: int):
    candidate = db.query(Candidate).filter(
        Candidate.user_id == user_id
    ).first()

    if not candidate:
        return {"error": "Candidate profile not found."}

    results = db.query(
        Job.title,
        Application.match_score,
        Application.status,
        Application.skill_gaps
    ).join(
        Application,
        Application.job_id == Job.id
    ).filter(
        Application.candidate_id == candidate.id
    ).all()

    return [
        {
            "job_title": row.title,
            "match_score": round(row.match_score or 0, 2),
            "status": row.status,
            "skill_gaps": safe_parse_skill_gaps(row.skill_gaps)
        }
        for row in results
    ]

def safe_parse_skill_gaps(value):
    if not value:
        return []

    try:
        parsed = json.loads(value)
        return parsed if isinstance(parsed, list) else []
    except (json.JSONDecodeError, TypeError):
        return []


def get_top_candidates(db: Session, user_id: int, job_id: int, limit: int = 5):
    # Verify that this job belongs to the logged-in recruiter
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.created_by == user_id
    ).first()

    if not job:
        return {"error": "Job not found or access denied."}

    results = db.query(
        Candidate.full_name,
        Application.match_score,
        Application.status,
        Application.skill_gaps
    ).join(
        Application,
        Application.candidate_id == Candidate.id
    ).filter(
        Application.job_id == job_id
    ).order_by(
        Application.match_score.desc()
    ).limit(limit).all()

    return [
        {
            "candidate_name": row.full_name,
            "match_score": round(row.match_score or 0, 2),
            "status": row.status,
            "skill_gaps": safe_parse_skill_gaps(row.skill_gaps)
        }
        for row in results
    ]

def compare_candidates(db: Session, user_id: int, job_id: int):
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.created_by == user_id
    ).first()

    if not job:
        return {"error": "Job not found or access denied."}

    results = db.query(
        Candidate.full_name,
        Application.match_score,
        Application.status,
        Application.skill_gaps
    ).join(
        Application,
        Application.candidate_id == Candidate.id
    ).filter(
        Application.job_id == job_id
    ).order_by(
        Application.match_score.desc()
    ).all()

    return [
        {
            "candidate_name": row.full_name,
            "match_score": round(row.match_score or 0, 2),
            "status": row.status,
            "skill_gaps": safe_parse_skill_gaps(row.skill_gaps)
        }
        for row in results
    ]

def get_recruitment_funnel(db: Session, user_id: int):
    jobs = db.query(Job).filter(
        Job.created_by == user_id
    ).all()

    job_ids = [job.id for job in jobs]

    if not job_ids:
        return {
            "total_applications": 0,
            "status_breakdown": {}
        }

    results = db.query(
        Application.status,
        func.count(Application.id)
    ).filter(
        Application.job_id.in_(job_ids)
    ).group_by(
        Application.status
    ).all()

    status_breakdown = {
        status: count
        for status, count in results
    }

    return {
        "total_applications": sum(status_breakdown.values()),
        "status_breakdown": status_breakdown
    }

def get_time_to_hire(db: Session, user_id: int):
    jobs = db.query(Job).filter(
        Job.created_by == user_id
    ).all()

    job_ids = [job.id for job in jobs]

    if not job_ids:
        return {
            "total_hires": 0,
            "average_time_to_hire_days": 0,
            "hiring_details": []
        }

    applications = db.query(Application).filter(
        Application.job_id.in_(job_ids),
        Application.hired_at.isnot(None),
        Application.created_at.isnot(None)
    ).all()

    hiring_details = []

    for application in applications:
        days = (
            application.hired_at - application.created_at
        ).total_seconds() / 86400

        hiring_details.append({
            "application_id": application.id,
            "time_to_hire_days": round(days, 2)
        })

    average_days = (
        sum(item["time_to_hire_days"] for item in hiring_details)
        / len(hiring_details)
        if hiring_details else 0
    )

    return {
        "total_hires": len(hiring_details),
        "average_time_to_hire_days": round(average_days, 2),
        "hiring_details": hiring_details
    }

def get_common_skill_gaps(db: Session, user_id: int):
    jobs = db.query(Job).filter(
        Job.created_by == user_id
    ).all()

    job_ids = [job.id for job in jobs]

    if not job_ids:
        return {
            "total_applications": 0,
            "common_missing_skills": []
        }

    applications = db.query(Application).filter(
        Application.job_id.in_(job_ids)
    ).all()

    skill_counter = Counter()

    for application in applications:
        gaps = safe_parse_skill_gaps(application.skill_gaps)

        for skill in gaps:
            if isinstance(skill, str) and skill.strip():
                skill_counter[skill.strip().lower()] += 1

    return {
        "total_applications": len(applications),
        "common_missing_skills": [
            {
                "skill": skill,
                "count": count
            }
            for skill, count in skill_counter.most_common(10)
        ]
    }
