from sqlalchemy import Column, Integer, Float, String, Text
from sqlalchemy import ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.sql import func
from app.database import Base

class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)
    candidate_id = Column(Integer, ForeignKey("candidates.id"), nullable=False)
    match_score = Column(Float, default=0.0)
    status = Column(String(50), default="Pending")
    skill_gaps = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    hired_at = Column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        UniqueConstraint("job_id", "candidate_id"),
    )