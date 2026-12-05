
import json

from fastapi import (
    APIRouter, UploadFile, File, HTTPException,
    status, Depends
)
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.candidate import Candidate
from app.models.user import User
from app.core.dependencies import require_candidate
from app.services.resume_parser import extract_resume_text
from app.services.text_preprocessing import preprocess_resume
from app.services.candidate_extractor import extract_candidate_info

router = APIRouter(
    prefix="/resumes",
    tags=["Resume Processing"]
)

MAX_FILE_SIZE = 10 * 1024 * 1024


@router.post("/me", status_code=status.HTTP_201_CREATED)
async def upload_my_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_candidate)
):
    if not file.filename:
        raise HTTPException(400, "Filename is required")

    if not file.filename.lower().endswith((".pdf", ".docx")):
        raise HTTPException(
            400,
            "Only PDF and DOCX files are supported"
        )

    file_bytes = await file.read()

    if not file_bytes:
        raise HTTPException(400, "Uploaded file is empty")

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(413, "File size exceeds 10 MB")

    try:
        extracted_text = extract_resume_text(
            file_bytes,
            file.filename
        )

        cleaned_text = preprocess_resume(extracted_text)

        if not cleaned_text:
            raise HTTPException(
                400,
                "No readable text found in the uploaded resume"
            )

        candidate_info = extract_candidate_info(extracted_text)

        candidate = db.query(Candidate).filter(
            Candidate.user_id == current_user.id
        ).first()

        # Attach an existing unlinked profile if its email matches
        if not candidate:
            candidate = db.query(Candidate).filter(
                Candidate.email == current_user.email,
                Candidate.user_id.is_(None)
            ).first()

        if not candidate:
            candidate = Candidate(
                user_id=current_user.id,
                full_name=current_user.full_name,
                email=current_user.email,
                source="Candidate Portal"
            )
            db.add(candidate)

        elif candidate.user_id is None:
            candidate.user_id = current_user.id

        candidate.full_name = current_user.full_name
        candidate.email = current_user.email
        candidate.phone = candidate_info["phone"]
        candidate.resume_filename = file.filename
        candidate.resume_text = cleaned_text
        candidate.skills = json.dumps(candidate_info["skills"])
        candidate.education = json.dumps(candidate_info["education"])
        candidate.experience_years = candidate_info["experience_years"]
        candidate.source = "Candidate Portal"

        db.commit()
        db.refresh(candidate)

        return {
            "message": "Resume uploaded and profile updated successfully",
            "candidate_id": candidate.id,
            "candidate": {
                "full_name": candidate.full_name,
                "email": candidate.email,
                "phone": candidate.phone,
                "skills": candidate_info["skills"],
                "education": candidate_info["education"],
                "experience_years": candidate.experience_years,
                "resume_filename": candidate.resume_filename
            }
        }

    except HTTPException:
        db.rollback()
        raise

    except ValueError as error:
        db.rollback()
        raise HTTPException(400, detail=str(error))

    except Exception:
        db.rollback()
        raise HTTPException(
            500,
            "Internal error while processing resume"
        )
