"""
Resume routes — upload and parse resume
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from database.db import get_db
from database.models import ResumeData
from middleware.auth import get_current_user
from ai_modules.resume_parser import parse_resume

router = APIRouter(prefix="/api/resume", tags=["Resume"])


@router.post("/upload")
async def upload_resume(file: UploadFile = File(...), current_user: dict = Depends(get_current_user),
                        db: Session = Depends(get_db)):
    """Upload and parse a resume PDF"""
    if not (file.filename or '').lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files accepted")

    content = await file.read()
    parsed = parse_resume(content)
    if not parsed.get("raw_text"):
        raise HTTPException(status_code=422, detail=parsed.get("warnings", ["Could not extract text from this PDF."])[0])

    # Store parsed data
    existing = db.query(ResumeData).filter(ResumeData.user_id == current_user["user_id"]).first()
    if existing:
        existing.filename = file.filename
        existing.skills = parsed["skills"]
        existing.projects = parsed["projects"]
        existing.education = parsed["education"]
        existing.experience = parsed["experience"]
        existing.technologies = parsed["technologies"]
        existing.raw_text = parsed["raw_text"]
    else:
        stored_fields = {key: parsed[key] for key in (
            "skills", "projects", "education", "experience", "technologies", "raw_text"
        )}
        resume = ResumeData(
            user_id=current_user["user_id"],
            filename=file.filename,
            **stored_fields,
        )
        db.add(resume)

    db.commit()
    return {"message": "Resume parsed successfully", "data": parsed}


@router.get("/data")
def get_resume_data(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get parsed resume data"""
    resume = db.query(ResumeData).filter(
        ResumeData.user_id == current_user["user_id"]
    ).order_by(ResumeData.uploaded_at.desc()).first()

    if not resume:
        raise HTTPException(status_code=404, detail="No resume data found")

    # Older versions stored inferred fields such as "University" and "Professional".
    # Their schema is distinguishable from the current verbatim-text records.
    old_items = (resume.education or []) + (resume.projects or []) + (resume.experience or [])
    legacy_shape = any(isinstance(item, dict) and "text" not in item for item in old_items)
    placeholder_values = any(
        isinstance(item, dict) and (
            item.get("institution") == "University"
            or item.get("company") == "Company"
            or item.get("role") == "Professional"
            or item.get("name") == "Project"
        ) for item in old_items
    )
    if legacy_shape or placeholder_values or not resume.raw_text or len(resume.raw_text.strip()) < 50:
        raise HTTPException(status_code=404, detail="Please upload your resume again. Older analysis may contain inferred or placeholder details.")

    return {
        "filename": resume.filename,
        "skills": resume.skills,
        "projects": resume.projects,
        "education": resume.education,
        "experience": resume.experience,
        "technologies": resume.technologies,
        "raw_text": resume.raw_text,
        "warnings": ["Education, experience, and project details are copied from the PDF text. Review them against the source text."],
        "uploaded_at": resume.uploaded_at.isoformat() if resume.uploaded_at else None,
    }
