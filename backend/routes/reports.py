"""
Report routes — get reports, download PDF
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.db import get_db
from database.models import Report, Interview
from middleware.auth import get_current_user

router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.get("/")
def get_reports(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get all reports for current user"""
    reports = db.query(Report).filter(
        Report.user_id == current_user["user_id"]
    ).order_by(Report.created_at.desc()).all()
    latest_by_interview = {}
    for report in reports:
        latest_by_interview.setdefault(report.interview_id, report)
    reports = list(latest_by_interview.values())

    return [{
        "id": r.id,
        "interview_id": r.interview_id,
        "type": r.interview.type if r.interview else None,
        "domain": r.interview.domain if r.interview else None,
        "technical_score": r.technical_score,
        "communication_score": r.communication_score,
        "confidence_score": r.confidence_score,
        "fluency_score": r.fluency_score,
        "problem_solving_score": r.problem_solving_score,
        "overall": round((r.technical_score + r.communication_score + r.confidence_score +
                          r.fluency_score + r.problem_solving_score) / 5, 1),
        "strengths": r.strengths,
        "weaknesses": r.weaknesses,
        "suggestions": r.suggestions,
        "emotion_summary": r.emotion_summary,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    } for r in reports]


@router.get("/{report_id}")
def get_report(report_id: int, current_user: dict = Depends(get_current_user),
               db: Session = Depends(get_db)):
    """Get detailed report by ID"""
    report = db.query(Report).filter(
        Report.id == report_id,
        Report.user_id == current_user["user_id"]
    ).first()

    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    interview = db.query(Interview).filter(Interview.id == report.interview_id).first()

    return {
        "id": report.id,
        "interview": {
            "id": interview.id if interview else None,
            "type": interview.type if interview else None,
            "domain": interview.domain if interview else None,
            "questions": interview.questions if interview else [],
            "answers": interview.answers if interview else [],
        },
        "scores": {
            "technical": report.technical_score,
            "communication": report.communication_score,
            "confidence": report.confidence_score,
            "fluency": report.fluency_score,
            "problem_solving": report.problem_solving_score,
        },
        "overall": round((report.technical_score + report.communication_score +
                          report.confidence_score + report.fluency_score +
                          report.problem_solving_score) / 5, 1),
        "strengths": report.strengths,
        "weaknesses": report.weaknesses,
        "suggestions": report.suggestions,
        "emotion_summary": report.emotion_summary,
        "created_at": report.created_at.isoformat() if report.created_at else None,
    }


@router.get("/{report_id}/pdf")
def get_report_pdf(report_id: int, current_user: dict = Depends(get_current_user),
                   db: Session = Depends(get_db)):
    """Get report data formatted for PDF generation (client-side)"""
    report = db.query(Report).filter(
        Report.id == report_id,
        Report.user_id == current_user["user_id"]
    ).first()

    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    interview = db.query(Interview).filter(Interview.id == report.interview_id).first()

    overall = round((report.technical_score + report.communication_score +
                      report.confidence_score + report.fluency_score +
                      report.problem_solving_score) / 5, 1)

    return {
        "title": f"{interview.type.title() if interview else 'Interview'} Report",
        "domain": interview.domain if interview else "",
        "date": report.created_at.strftime("%B %d, %Y") if report.created_at else "",
        "overall_score": overall,
        "scores": {
            "Technical": report.technical_score,
            "Communication": report.communication_score,
            "Confidence": report.confidence_score,
            "Fluency": report.fluency_score,
            "Problem Solving": report.problem_solving_score,
        },
        "strengths": report.strengths or [],
        "weaknesses": report.weaknesses or [],
        "suggestions": report.suggestions or [],
        "questions": interview.questions if interview else [],
        "answers": interview.answers if interview else [],
    }
