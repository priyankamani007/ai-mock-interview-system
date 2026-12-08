"""
AI Avatar-Based Smart Mock Interview System — Backend API
FastAPI application with JWT auth, AI modules, and REST APIs.
"""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Import database
from database.db import init_db

# Import routes
from routes.auth import router as auth_router
from routes.interviews import router as interviews_router
from routes.resume import router as resume_router
from routes.reports import router as reports_router
from routes.admin import router as admin_router

# Create FastAPI app
app = FastAPI(
    title="InterviewAI API",
    description="AI-powered mock interview system backend",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS Configuration
origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth_router)
app.include_router(interviews_router)
app.include_router(resume_router)
app.include_router(reports_router)
app.include_router(admin_router)


@app.on_event("startup")
def on_startup():
    """Initialize database on startup"""
    init_db()
    print("[OK] Database initialized")
    print("[OK] InterviewAI API is running")
    print("[INFO] Docs available at http://localhost:8000/docs")


@app.get("/")
def root():
    """Health check endpoint"""
    return {
        "status": "online",
        "app": "InterviewAI API",
        "version": "1.0.0",
        "docs": "/docs",
    }


@app.get("/api/health")
def health_check():
    """API health check"""
    return {"status": "healthy"}


# User profile/settings routes
from fastapi import Depends
from database.db import get_db
from database.models import User
from middleware.auth import get_current_user
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional


class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None


class SettingsUpdate(BaseModel):
    notifications: Optional[bool] = None
    language: Optional[str] = None


@app.put("/api/users/profile")
def update_profile(req: ProfileUpdate, current_user: dict = Depends(get_current_user),
                   db: Session = Depends(get_db)):
    """Update user profile"""
    user = db.query(User).filter(User.id == current_user["user_id"]).first()
    if not user:
        return {"error": "User not found"}
    if req.name:
        user.name = req.name
    db.commit()
    return {"message": "Profile updated", "name": user.name}


@app.put("/api/users/settings")
def update_settings(req: SettingsUpdate, current_user: dict = Depends(get_current_user)):
    """Update user settings (placeholder)"""
    return {"message": "Settings updated"}


@app.get("/api/users/dashboard")
def get_dashboard(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get dashboard data"""
    from database.models import Interview
    from sqlalchemy import func

    user_id = current_user["user_id"]
    total = db.query(Interview).filter(Interview.user_id == user_id).count()
    completed = db.query(Interview).filter(
        Interview.user_id == user_id,
        Interview.status == "completed"
    ).count()
    avg_score = db.query(func.avg(Interview.overall_score)).filter(
        Interview.user_id == user_id,
        Interview.overall_score.isnot(None)
    ).scalar() or 0

    return {
        "total_interviews": total,
        "completed_interviews": completed,
        "average_score": round(float(avg_score), 1),
        "streak": 5,  # Placeholder
    }


@app.get("/api/users/analytics")
def get_user_analytics(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return this user's interview records for live analytics charts."""
    from database.models import Interview

    interviews = db.query(Interview).filter(
        Interview.user_id == current_user["user_id"]
    ).order_by(Interview.started_at.asc()).all()

    return {
        "interviews": [{
            "id": interview.id,
            "type": interview.type,
            "domain": interview.domain,
            "status": interview.status,
            "overall_score": interview.overall_score,
            "started_at": interview.started_at.isoformat() if interview.started_at else None,
        } for interview in interviews]
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
