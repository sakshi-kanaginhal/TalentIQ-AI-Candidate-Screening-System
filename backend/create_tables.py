from app.database import Base, engine
from app.models import User, Job, Candidate, Application

Base.metadata.create_all(bind=engine)

print("All database tables created successfully!")