"""Conservative, evidence-based extraction from selectable-text resume PDFs."""
import io
import re


SECTION_ALIASES = {
    "skills": {"skills", "technical skills", "core skills", "key skills", "technologies", "technical expertise"},
    "education": {"education", "academic background", "academic qualifications", "qualifications"},
    "experience": {"experience", "work experience", "professional experience", "employment history", "work history"},
    "projects": {"projects", "personal projects", "academic projects", "selected projects"},
    "certifications": {"certifications", "certificates"},
    "summary": {"summary", "profile", "professional summary", "objective"},
}
ALL_HEADINGS = set().union(*SECTION_ALIASES.values())


def parse_resume(pdf_content: bytes) -> dict:
    """Extract literal section text and exact skill mentions; never invent missing details."""
    raw_text = _extract_text(pdf_content)
    empty = {
        "skills": [], "projects": [], "education": [], "experience": [],
        "technologies": [], "raw_text": raw_text[:15000], "warnings": [],
    }
    if not raw_text:
        empty["warnings"].append(
            "No selectable text was found. This PDF may be scanned; run OCR or upload a text-based PDF."
        )
        return empty

    sections = _split_sections(raw_text)
    skills_text = "\n".join(sections.get("skills", []))
    if not skills_text:
        empty["warnings"].append(
            "No skills section was found, so skills were not guessed from unrelated resume text."
        )
    skills = _extract_skills(skills_text)

    education_lines = sections.get("education", [])
    if not education_lines:
        education_lines = [
            line for line in _clean_lines(raw_text)
            if _DEGREE_PATTERN.search(line) and _has_education_evidence(line)
        ]
    if not education_lines:
        empty["warnings"].append("No education section or clearly labeled degree was found.")

    experience_lines = sections.get("experience", [])
    if not experience_lines:
        empty["warnings"].append("No experience section was found.")

    project_lines = sections.get("projects", [])
    if not project_lines:
        empty["warnings"].append("No projects section was found.")

    empty.update({
        "skills": skills,
        "technologies": skills.copy(),
        "education": [{"text": line} for line in education_lines],
        "experience": [{"text": line} for line in experience_lines],
        "projects": [{"text": line} for line in project_lines],
        "warnings": [
            "Education, experience, and project details are copied from their resume sections. Missing fields are left blank; check the source text below."
        ] + empty["warnings"],
    })
    return empty


def _extract_text(pdf_content: bytes) -> str:
    try:
        from PyPDF2 import PdfReader
        reader = PdfReader(io.BytesIO(pdf_content))
        return "\n".join(page.extract_text() or "" for page in reader.pages).strip()
    except Exception as exc:
        print(f"PDF extraction failed: {exc}")
        return ""


def _clean_lines(text: str) -> list[str]:
    lines = []
    for raw_line in text.replace("\r", "\n").split("\n"):
        line = re.sub(r"\s+", " ", raw_line).strip(" \t•●▪◦*-|;")
        if line:
            lines.append(line)
    return lines


def _normalize_heading(value: str) -> str:
    return re.sub(r"[^a-z ]", "", value.lower()).strip()


def _split_sections(text: str) -> dict[str, list[str]]:
    sections = {name: [] for name in SECTION_ALIASES}
    aliases = {
        _normalize_heading(alias): section
        for section, names in SECTION_ALIASES.items()
        for alias in names
    }
    active = None
    for line in _clean_lines(text):
        # Accept both standalone headings and headings such as "Skills: Python, SQL".
        heading = re.match(r"^([A-Za-z][A-Za-z /&-]{1,45}?)(?:\s*:\s*(.*)|\s*[-–—]\s*(.*))?$", line)
        candidate = _normalize_heading(heading.group(1)) if heading else ""
        if candidate in aliases:
            active = aliases[candidate]
            tail = (heading.group(2) or heading.group(3) or "").strip()
            if tail:
                sections[active].append(tail)
            continue
        # A new known heading ends the previous section.
        if _normalize_heading(line.strip(":")) in aliases:
            active = aliases[_normalize_heading(line.strip(":"))]
            continue
        if active:
            sections[active].append(line)
    return {name: [line for line in lines if line] for name, lines in sections.items()}


_DEGREE_PATTERN = re.compile(
    r"(?<!\w)(?:b\.?\s?tech|b\.?\s?e\.?|m\.?\s?tech|m\.?\s?s\.?|m\.?\s?sc\.?|"
    r"b\.?\s?sc\.?|ph\.?\s?d\.?|mba|bca|mca|b\.?\s?com\.?|m\.?\s?com\.?)(?!\w)", re.I
)


def _has_education_evidence(line: str) -> bool:
    # Short abbreviations are only accepted when supported by an education keyword or a year.
    return bool(re.search(r"\b(education|degree|bachelor|master|university|college|institute|19\d{2}|20\d{2})\b", line, re.I))


def _extract_skills(skills_text: str) -> list[str]:
    known_skills = [
        "python", "javascript", "java", "c++", "c#", "ruby", "go", "rust", "swift",
        "react", "angular", "vue", "node.js", "express", "django", "flask", "fastapi",
        "html", "css", "sql", "nosql", "mongodb", "postgresql", "mysql", "redis",
        "docker", "kubernetes", "aws", "azure", "gcp", "git", "linux",
        "tensorflow", "pytorch", "scikit-learn", "pandas", "numpy",
        "machine learning", "deep learning", "nlp", "computer vision",
        "rest api", "graphql", "microservices", "ci/cd", "agile",
        "typescript", "tailwind", "next.js", "spring boot",
    ]
    normalized = skills_text.lower()
    return [skill for skill in known_skills
            if re.search(rf"(?<![a-z0-9]){re.escape(skill)}(?![a-z0-9])", normalized)]
