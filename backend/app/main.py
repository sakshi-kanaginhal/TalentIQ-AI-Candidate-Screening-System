from fastapi import FastAPI
from app.routes import auth, jobs, resumes, matching,candidates,applications,analytics, chatbot
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI(
    title="AI-Assisted Candidate Screening System",
    description="AI-powered resume screening and candidate ranking platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://talent-iq-ai-candidate-screening-sy.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth.router)
app.include_router(jobs.router)
app.include_router(resumes.router)
app.include_router(matching.router)
app.include_router(candidates.router)
app.include_router(applications.router)
app.include_router(analytics.router)
app.include_router(chatbot.router)

@app.get("/")
def home():
    return {
        "message": "AI Candidate Screening API is running!"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }