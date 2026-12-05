
from sqlalchemy import Column, Integer, String, Text, DateTime, Float
from sqlalchemy.sql import func
from app.database import Base
from sqlalchemy import ForeignKey

class Candidate(Base):
    __tablename__ = "candidates"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
    Integer,
    ForeignKey("users.id"),
    unique=True,
    nullable=True
)
    full_name = Column(String(150))
    email = Column(String(150), index=True)
    phone = Column(String(20))

    resume_filename = Column(String(255))
    resume_text = Column(Text)

    skills = Column(Text)
    education = Column(Text)
    experience_years = Column(Float)
    source = Column(String(100), default="Resume Upload")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
