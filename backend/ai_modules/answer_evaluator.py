"""
AI Answer Evaluator Module
Evaluates candidate answers using NLP scoring.
Uses OpenAI for advanced evaluation, falls back to keyword-based scoring.
"""
import os
import random


# Common technical keywords by domain for fallback scoring
DOMAIN_KEYWORDS = {
    "webdev": ["html", "css", "javascript", "react", "node", "api", "rest", "dom", "component",
               "state", "props", "hook", "render", "server", "client", "database", "sql",
               "async", "promise", "fetch", "http", "routing", "middleware"],
    "aiml": ["model", "training", "neural", "network", "layer", "gradient", "loss", "accuracy",
             "dataset", "feature", "classification", "regression", "supervised", "unsupervised",
             "deep learning", "tensor", "epoch", "batch", "optimization", "prediction"],
    "datascience": ["data", "analysis", "statistics", "visualization", "pandas", "numpy",
                    "correlation", "regression", "hypothesis", "sampling", "distribution",
                    "feature", "model", "prediction", "cleaning", "preprocessing"],
    "cybersecurity": ["encryption", "authentication", "vulnerability", "firewall", "protocol",
                      "attack", "security", "ssl", "tls", "hash", "token", "certificate"],
    "cloud": ["server", "container", "docker", "kubernetes", "scaling", "load balancer",
              "microservice", "deployment", "vpc", "instance", "storage", "cdn"],
}


def evaluate_answer(question: str, answer: str, interview_type: str = "technical",
                    domain: str = "webdev") -> dict:
    """
    Evaluate a candidate's answer.
    Returns scores, feedback, strengths, and areas for improvement.
    """
    api_key = os.getenv("OPENAI_API_KEY", "")
    if api_key and len(api_key) > 10:
        try:
            return _evaluate_with_openai(question, answer, interview_type, domain, api_key)
        except Exception as e:
            print(f"OpenAI evaluation failed, using fallback: {e}")

    return _evaluate_fallback(question, answer, interview_type, domain)


def _evaluate_fallback(question: str, answer: str, interview_type: str, domain: str) -> dict:
    """Keyword-based fallback evaluation"""
    answer_lower = answer.lower()
    words = answer_lower.split()
    word_count = len(words)

    # Technical score — keyword matching
    keywords = DOMAIN_KEYWORDS.get(domain, DOMAIN_KEYWORDS.get("webdev", []))
    matched_keywords = [kw for kw in keywords if kw in answer_lower]
    keyword_ratio = len(matched_keywords) / max(len(keywords), 1)
    technical_score = min(95, max(30, int(keyword_ratio * 60 + 40 + random.randint(-5, 10))))

    # Communication score — based on answer length and structure
    if word_count < 10:
        comm_score = random.randint(30, 50)
    elif word_count < 30:
        comm_score = random.randint(55, 70)
    elif word_count < 100:
        comm_score = random.randint(70, 85)
    else:
        comm_score = random.randint(80, 95)

    # Confidence score — based on hedging words
    hedging = ["maybe", "i think", "not sure", "possibly", "perhaps", "i guess"]
    hedging_count = sum(1 for h in hedging if h in answer_lower)
    confidence_score = max(40, min(95, 85 - hedging_count * 10 + random.randint(-5, 10)))

    # Fluency score — based on sentence structure
    sentences = [s.strip() for s in answer.replace("!", ".").replace("?", ".").split(".") if s.strip()]
    avg_sentence_len = sum(len(s.split()) for s in sentences) / max(len(sentences), 1)
    fluency_score = min(95, max(40, int(60 + min(avg_sentence_len, 15) * 2 + random.randint(-5, 5))))

    # Problem solving score
    problem_indicators = ["because", "therefore", "for example", "solution", "approach",
                          "first", "then", "finally", "step", "consider"]
    ps_matches = sum(1 for p in problem_indicators if p in answer_lower)
    problem_solving_score = min(95, max(35, 50 + ps_matches * 8 + random.randint(-5, 10)))

    # Generate feedback
    strengths = []
    weaknesses = []

    if technical_score >= 70:
        strengths.append("Good use of technical terminology")
    else:
        weaknesses.append("Consider using more domain-specific terms")

    if comm_score >= 70:
        strengths.append("Clear and well-structured response")
    else:
        weaknesses.append("Try to elaborate more in your answers")

    if confidence_score >= 70:
        strengths.append("Confident delivery")
    else:
        weaknesses.append("Avoid hedging language — be more assertive")

    if problem_solving_score >= 70:
        strengths.append("Good logical reasoning and problem-solving approach")
    else:
        weaknesses.append("Structure your answer with a clear problem-solving framework")

    if word_count > 50:
        strengths.append("Comprehensive answer with good detail")
    if matched_keywords:
        strengths.append(f"Relevant keywords used: {', '.join(matched_keywords[:3])}")

    return {
        "scores": {
            "technical": technical_score,
            "communication": comm_score,
            "confidence": confidence_score,
            "fluency": fluency_score,
            "problem_solving": problem_solving_score,
        },
        "overall": round((technical_score + comm_score + confidence_score +
                          fluency_score + problem_solving_score) / 5, 1),
        "strengths": strengths[:4],
        "weaknesses": weaknesses[:3],
        "suggestions": [
            "Practice explaining concepts with real-world examples",
            "Structure answers using the STAR method for behavioral questions",
            "Review key concepts in your domain regularly",
        ],
        "matched_keywords": matched_keywords[:5],
    }


def _evaluate_with_openai(question, answer, interview_type, domain, api_key):
    """Evaluate using OpenAI for more accurate scoring"""
    from openai import OpenAI
    client = OpenAI(api_key=api_key)

    prompt = f"""Evaluate this {interview_type} interview answer for the {domain} domain.

Question: {question}
Answer: {answer}

Score each category from 0-100:
1. Technical Accuracy
2. Communication Quality
3. Confidence Level
4. Fluency
5. Problem Solving

Also provide:
- 2-3 strengths
- 2-3 areas for improvement
- 2-3 specific suggestions

Return as JSON format:
{{
  "scores": {{"technical": N, "communication": N, "confidence": N, "fluency": N, "problem_solving": N}},
  "strengths": ["..."],
  "weaknesses": ["..."],
  "suggestions": ["..."]
}}"""

    response = client.chat.completions.create(
        model="gpt-3.5-turbo",
        messages=[
            {"role": "system", "content": "You are an expert interview evaluator. Return valid JSON only."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.3,
        max_tokens=500,
    )

    import json
    text = response.choices[0].message.content.strip()
    # Try to parse JSON from the response
    if "```json" in text:
        text = text.split("```json")[1].split("```")[0]
    elif "```" in text:
        text = text.split("```")[1].split("```")[0]

    result = json.loads(text)
    scores = result.get("scores", {})
    result["overall"] = round(sum(scores.values()) / max(len(scores), 1), 1)
    return result
