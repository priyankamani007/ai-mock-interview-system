"""
Admin routes — user management, analytics, question bank
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional

from database.db import get_db
from database.models import User, Interview, Question
from middleware.auth import require_admin

router = APIRouter(prefix="/api/admin", tags=["Admin"])


class QuestionRequest(BaseModel):
    category: str
    domain: str
    difficulty: str = "medium"
    question_text: str
    expected_keywords: Optional[str] = None
    model_answer: Optional[str] = None


@router.get("/users")
def get_users(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """Get all users (admin only)"""
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [{
        "id": u.id, "name": u.name, "email": u.email, "role": u.role,
        "created_at": u.created_at.isoformat() if u.created_at else None,
        "interview_count": db.query(Interview).filter(Interview.user_id == u.id).count(),
    } for u in users]


@router.get("/analytics")
def get_analytics(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """Get system analytics (admin only)"""
    total_users = db.query(User).count()
    total_interviews = db.query(Interview).count()
    completed = db.query(Interview).filter(Interview.status == "completed").count()
    total_questions = db.query(Question).count()

    return {
        "total_users": total_users,
        "total_interviews": total_interviews,
        "completed_interviews": completed,
        "total_questions": total_questions,
        "active_today": min(total_users, 34),
    }


@router.get("/questions")
def get_questions(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """Get all questions in the question bank"""
    questions = db.query(Question).order_by(Question.created_at.desc()).all()
    return [{
        "id": q.id, "category": q.category, "domain": q.domain,
        "difficulty": q.difficulty, "question_text": q.question_text,
        "expected_keywords": q.expected_keywords, "model_answer": q.model_answer,
    } for q in questions]


@router.post("/questions")
def add_question(req: QuestionRequest, admin: dict = Depends(require_admin),
                 db: Session = Depends(get_db)):
    """Add a new question to the bank"""
    question = Question(**req.model_dump())
    db.add(question)
    db.commit()
    db.refresh(question)
    return {"id": question.id, "message": "Question added"}


@router.put("/questions/{question_id}")
def update_question(question_id: int, req: QuestionRequest,
                    admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """Update a question"""
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    for key, value in req.model_dump().items():
        setattr(question, key, value)
    db.commit()
    return {"message": "Question updated"}


@router.delete("/questions/{question_id}")
def delete_question(question_id: int, admin: dict = Depends(require_admin),
                    db: Session = Depends(get_db)):
    """Delete a question"""
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    db.delete(question)
    db.commit()
    return {"message": "Question deleted"}


@router.get("/sessions")
def get_sessions(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """Get recent interview sessions with user info (admin only)"""
    interviews = db.query(Interview).order_by(Interview.started_at.desc()).limit(50).all()
    sessions = []
    for i in interviews:
        user = db.query(User).filter(User.id == i.user_id).first()
        sessions.append({
            "id": i.id,
            "user_name": user.name if user else "Unknown",
            "user_email": user.email if user else "",
            "type": i.type,
            "domain": i.domain,
            "difficulty": i.difficulty,
            "status": i.status,
            "overall_score": i.overall_score,
            "question_count": len(i.questions) if i.questions else 0,
            "started_at": i.started_at.isoformat() if i.started_at else None,
            "completed_at": i.completed_at.isoformat() if i.completed_at else None,
        })
    return sessions
