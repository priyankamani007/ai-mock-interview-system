"""
AI Question Generator Module
Generates interview questions based on type, domain, difficulty, and resume data.
Uses OpenAI API when available, falls back to built-in question bank.
"""
import os
import random

# Built-in question bank (used when OpenAI API is not configured)
QUESTION_BANK = {
    "technical": {
        "webdev": {
            "easy": [
                "What is the difference between HTML and HTML5?",
                "Explain CSS Box Model.",
                "What are semantic HTML elements?",
                "What is the difference between let, const, and var in JavaScript?",
                "Explain what a REST API is.",
            ],
            "medium": [
                "Explain the difference between REST and GraphQL APIs. When would you choose one over the other?",
                "What is the Virtual DOM in React and how does it improve performance?",
                "Describe the concept of closures in JavaScript with a practical example.",
                "How would you optimize the performance of a web application?",
                "Explain the SOLID principles and how they apply to frontend development.",
                "What is the difference between server-side rendering and client-side rendering?",
                "Explain how React hooks work and why they were introduced.",
                "What is CORS and how do you handle it?",
            ],
            "hard": [
                "Design a real-time collaborative editing system like Google Docs.",
                "How would you implement a micro-frontend architecture?",
                "Explain the event loop in Node.js in detail with examples.",
                "How would you design a scalable WebSocket-based chat application?",
                "Describe strategies for handling state management in large React applications.",
            ],
        },
        "aiml": {
            "easy": [
                "What is machine learning?",
                "Explain the difference between classification and regression.",
                "What is overfitting and how can you prevent it?",
                "What is a neural network?",
                "Explain what training data and test data are.",
            ],
            "medium": [
                "Explain the difference between supervised and unsupervised learning with examples.",
                "What is backpropagation and how does it work in neural networks?",
                "Describe the bias-variance tradeoff in machine learning.",
                "How would you handle an imbalanced dataset in a classification problem?",
                "Explain transfer learning and when you would use it.",
                "What are GANs and how do they work?",
                "Explain the attention mechanism in transformers.",
            ],
            "hard": [
                "Design an end-to-end ML pipeline for a recommendation system.",
                "Explain the mathematics behind gradient descent optimization.",
                "How would you deploy and monitor ML models in production?",
                "Describe the architecture of GPT and explain self-attention.",
                "How would you handle concept drift in a production ML system?",
            ],
        },
        "datascience": {
            "easy": [
                "What is the difference between mean, median, and mode?",
                "Explain what a dataset is.",
                "What tools do data scientists commonly use?",
                "What is data visualization?",
                "Explain the difference between structured and unstructured data.",
            ],
            "medium": [
                "What is the difference between correlation and causation?",
                "Explain the concept of p-value in hypothesis testing.",
                "How do you handle missing data in a large dataset?",
                "Describe the difference between L1 and L2 regularization.",
                "What is feature engineering and why is it important?",
                "Explain A/B testing and how you would design one.",
            ],
            "hard": [
                "Design a data pipeline for processing terabytes of streaming data.",
                "Explain Bayesian inference and its applications.",
                "How would you build a real-time fraud detection system?",
                "Describe the CAP theorem implications for data systems.",
            ],
        },
        "cybersecurity": {
            "medium": [
                "Explain the difference between symmetric and asymmetric encryption.",
                "What is a SQL injection attack and how can it be prevented?",
                "Describe the concept of Zero Trust Architecture.",
                "How does HTTPS work and what role does TLS play?",
                "Explain the OWASP Top 10 vulnerabilities.",
            ],
        },
        "cloud": {
            "medium": [
                "What is the difference between IaaS, PaaS, and SaaS?",
                "Explain the concept of auto-scaling in cloud computing.",
                "What are containers and how do they differ from virtual machines?",
                "Describe the CAP theorem and its implications for distributed systems.",
                "How would you design a highly available cloud architecture?",
            ],
        },
    },
    "hr": {
        "_default": {
            "medium": [
                "Tell me about yourself and your background.",
                "Where do you see yourself in the next 5 years?",
                "What are your strengths and weaknesses?",
                "Why should we hire you for this position?",
                "Describe a challenging situation at work and how you handled it.",
                "What motivates you in your career?",
                "Why are you interested in this company?",
                "How do you handle stress and pressure?",
            ],
        },
    },
    "behavioral": {
        "_default": {
            "medium": [
                "Tell me about a time when you had to meet a tight deadline.",
                "Describe a situation where you had a conflict with a team member.",
                "Give an example of a time you showed leadership.",
                "Tell me about a project failure and what you learned from it.",
                "Describe a time when you had to learn a new technology quickly.",
                "Give an example of when you went above and beyond.",
                "Tell me about a time you had to make a difficult decision.",
            ],
        },
    },
    "aptitude": {
        "_default": {
            "medium": [
                "If a train travels 60 km in 40 minutes, what is its speed in km/h?",
                "A team of 5 completes a project in 10 days. How many days for 10 people?",
                "What comes next: 2, 6, 12, 20, 30, ?",
                "If all roses are flowers and some flowers fade quickly, can we say some roses fade quickly?",
                "A shopkeeper gives 20% discount and still makes 25% profit. Find the cost price ratio.",
            ],
        },
    },
}


def generate_questions(interview_type: str, domain: str, difficulty: str = "medium",
                       count: int = 5, resume_data: dict = None) -> list:
    """
    Generate interview questions based on parameters.
    Falls back to built-in bank when OpenAI is not available.
    """
    # Try OpenAI first
    api_key = os.getenv("OPENAI_API_KEY", "")
    if api_key and len(api_key) > 10:
        try:
            return _generate_with_openai(interview_type, domain, difficulty, count, resume_data, api_key)
        except Exception as e:
            print(f"OpenAI generation failed, using fallback: {e}")

    # Fallback to built-in questions
    return _get_from_bank(interview_type, domain, difficulty, count)


def _get_from_bank(interview_type: str, domain: str, difficulty: str, count: int) -> list:
    """Get questions from built-in bank"""
    type_bank = QUESTION_BANK.get(interview_type, QUESTION_BANK.get("technical", {}))
    domain_bank = type_bank.get(domain, type_bank.get("_default", {}))
    diff_bank = domain_bank.get(difficulty, domain_bank.get("medium", []))

    if not diff_bank:
        # Flatten all available questions for this type
        all_questions = []
        for d in type_bank.values():
            for questions in d.values():
                all_questions.extend(questions)
        diff_bank = all_questions if all_questions else ["Tell me about yourself."]

    # Select random questions, repeat if needed
    selected = []
    pool = list(diff_bank)
    random.shuffle(pool)
    while len(selected) < count:
        for q in pool:
            if len(selected) >= count:
                break
            selected.append(q)

    return selected


def _generate_with_openai(interview_type, domain, difficulty, count, resume_data, api_key):
    """Generate questions using OpenAI API"""
    from openai import OpenAI
    client = OpenAI(api_key=api_key)

    resume_context = ""
    if resume_data:
        skills = ", ".join(resume_data.get("skills", []))
        resume_context = f"\nCandidate's skills: {skills}"

    prompt = f"""Generate {count} {difficulty} difficulty {interview_type} interview questions 
for the {domain} domain.{resume_context}

Return only the questions, one per line, numbered 1-{count}.
Make them realistic, specific, and progressively challenging."""

    response = client.chat.completions.create(
        model="gpt-3.5-turbo",
        messages=[
            {"role": "system", "content": "You are an expert technical interviewer."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.8,
        max_tokens=1000,
    )

    text = response.choices[0].message.content.strip()
    # Parse numbered questions
    questions = []
    for line in text.split("\n"):
        line = line.strip()
        if line and line[0].isdigit():
            # Remove numbering
            parts = line.split(".", 1) if "." in line[:3] else line.split(")", 1)
            q = parts[-1].strip() if len(parts) > 1 else line
            if q:
                questions.append(q)

    return questions[:count] if questions else _get_from_bank(interview_type, domain, difficulty, count)
