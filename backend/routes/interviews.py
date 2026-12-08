"""
Interview routes — start, answer, complete, history
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from typing import Optional
import json

from database.db import get_db
from database.models import Interview, Report
from middleware.auth import get_current_user
from ai_modules.question_generator import generate_questions
from ai_modules.answer_evaluator import evaluate_answer

router = APIRouter(prefix="/api/interviews", tags=["Interviews"])


class StartInterviewRequest(BaseModel):
    type: str
    domain: str
    difficulty: str = "medium"
    count: int = 5


class SubmitAnswerRequest(BaseModel):
    answer: str
    question_index: int
    emotion_data: Optional[dict] = None


class CompleteInterviewRequest(BaseModel):
    emotion_summary: Optional[dict] = None


@router.post("/start")
def start_interview(req: StartInterviewRequest, current_user: dict = Depends(get_current_user),
                    db: Session = Depends(get_db)):
    """Start a new interview session"""
    questions = generate_questions(req.type, req.domain, req.difficulty, req.count)

    interview = Interview(
        user_id=current_user["user_id"],
        type=req.type,
        domain=req.domain,
        difficulty=req.difficulty,
        status="in_progress",
        questions=questions,
        answers=[],
        scores=[],
        emotion_data=[],
    )
    db.add(interview)
    db.commit()
    db.refresh(interview)

    return {
        "interview_id": interview.id,
        "questions": questions,
        "type": interview.type,
        "domain": interview.domain,
    }


@router.get("/{interview_id}/question")
def get_question(interview_id: int, current_user: dict = Depends(get_current_user),
                 db: Session = Depends(get_db)):
    """Get the next unanswered question"""
    interview = db.query(Interview).filter(
        Interview.id == interview_id,
        Interview.user_id == current_user["user_id"]
    ).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    answered_count = len(interview.answers) if interview.answers else 0
    questions = interview.questions or []

    if answered_count >= len(questions):
        return {"completed": True, "message": "All questions answered"}

    return {
        "question_index": answered_count,
        "question": questions[answered_count],
        "total": len(questions),
    }


@router.post("/{interview_id}/answer")
def submit_answer(interview_id: int, req: SubmitAnswerRequest,
                  current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Submit an answer for evaluation"""
    interview = db.query(Interview).filter(
        Interview.id == interview_id,
        Interview.user_id == current_user["user_id"]
    ).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    questions = interview.questions or []
    if req.question_index >= len(questions):
        raise HTTPException(status_code=400, detail="Invalid question index")

    # Evaluate the answer
    question = questions[req.question_index]
    evaluation = evaluate_answer(question, req.answer, interview.type, interview.domain)

    # Update interview data
    answers = list(interview.answers or [])
    answers.append(req.answer)
    interview.answers = answers

    scores = list(interview.scores or [])
    score_record = dict(evaluation["scores"])
    score_record["_feedback"] = {
        "strengths": evaluation.get("strengths", []),
        "weaknesses": evaluation.get("weaknesses", []),
        "suggestions": evaluation.get("suggestions", []),
    }
    scores.append(score_record)
    interview.scores = scores

    if req.emotion_data:
        emotion_data = list(interview.emotion_data or [])
        emotion_data.append(req.emotion_data)
        interview.emotion_data = emotion_data

    db.commit()

    return {
        "evaluation": evaluation,
        "question_index": req.question_index,
    }


@router.post("/{interview_id}/complete")
def complete_interview(interview_id: int, req: Optional[CompleteInterviewRequest] = None,
                       current_user: dict = Depends(get_current_user),
                       db: Session = Depends(get_db)):
    """Complete an interview and generate report"""
    interview = db.query(Interview).filter(
        Interview.id == interview_id,
        Interview.user_id == current_user["user_id"]
    ).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    interview.status = "completed"
    interview.completed_at = datetime.now(timezone.utc)
    emotion_summary = req.emotion_summary if req else None
    if emotion_summary:
        interview.emotion_data = emotion_summary

    # Calculate overall scores
    scores_list = interview.scores or []
    if scores_list:
        avg = lambda key: sum(s.get(key, 0) for s in scores_list) / len(scores_list)
        tech = avg("technical")
        comm = avg("communication")
        conf = avg("confidence")
        flu = avg("fluency")
        ps = avg("problem_solving")
        overall = (tech + comm + conf + flu + ps) / 5
    else:
        tech = comm = conf = flu = ps = overall = 0

    interview.overall_score = round(overall, 1)

    def collect_feedback(field):
        values = []
        for score in scores_list:
            for item in (score.get("_feedback") or {}).get(field, []):
                if item and item not in values:
                    values.append(item)
        return values[:6]

    strengths = collect_feedback("strengths")
    weaknesses = collect_feedback("weaknesses")
    suggestions = collect_feedback("suggestions")

    report = db.query(Report).filter(
        Report.interview_id == interview.id,
        Report.user_id == current_user["user_id"],
    ).order_by(Report.created_at.desc()).first()
    report_values = {
        "technical_score": round(tech, 1),
        "communication_score": round(comm, 1),
        "confidence_score": round(conf, 1),
        "fluency_score": round(flu, 1),
        "problem_solving_score": round(ps, 1),
        "strengths": strengths,
        "weaknesses": weaknesses,
        "suggestions": suggestions,
        "emotion_summary": emotion_summary or {},
    }
    if report:
        for field, value in report_values.items():
            setattr(report, field, value)
    else:
        report = Report(
            interview_id=interview.id,
            user_id=current_user["user_id"],
            **report_values,
        )
        db.add(report)
    db.commit()
    db.refresh(report)

    return {
        "interview_id": interview.id,
        "report_id": report.id,
        "overall_score": interview.overall_score,
        "emotion_summary": emotion_summary,
        "scores": {
            "technical": report.technical_score,
            "communication": report.communication_score,
            "confidence": report.confidence_score,
            "fluency": report.fluency_score,
            "problem_solving": report.problem_solving_score,
        }
    }


@router.get("/history")
def get_history(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get interview history for the current user"""
    interviews = db.query(Interview).filter(
        Interview.user_id == current_user["user_id"]
    ).order_by(Interview.started_at.desc()).limit(20).all()

    return [{
        "id": i.id,
        "type": i.type,
        "domain": i.domain,
        "status": i.status,
        "overall_score": i.overall_score,
        "started_at": i.started_at.isoformat() if i.started_at else None,
        "completed_at": i.completed_at.isoformat() if i.completed_at else None,
        "question_count": len(i.questions) if i.questions else 0,
    } for i in interviews]
