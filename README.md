# 🎯 InterviewAI — Smart Mock Interview System
Practice smarter. Speak confidently. Get interview-ready.

An AI-powered mock interview platform designed to help candidates practice technical and resume-based interviews, improve communication, and receive intelligent feedback.
---

## 📌 About the Project

**InterviewAI** is a web-based mock interview application that helps students and job seekers prepare for interviews through an interactive practice environment.

It combines AI-based question generation and answer evaluation with voice interaction, resume parsing, interview reports, and optional camera-based facial-expression estimates.

## ✨ Key Features

- 🤖 **AI-Powered Interviews** – Practice technical and resume-based interview questions.
- 🎤 **Voice Interaction** – Experience spoken questions and answers.
- 📄 **Resume Analysis** – Upload and parse your resume for interview preparation.
- 📊 **Performance Reports** – Review interview feedback and progress.
- 🧠 **Answer Evaluation** – Receive feedback to help improve your responses.
- 👤 **User Authentication** – Create an account and access your interview dashboard.
- 📷 **Expression Detection** – Optional camera-based visible facial-expression estimates.

## 🛠️ Tech Stack

| Category | Technologies                                       |
| -------- | -------------------------------------------------- |
| Frontend | React, JavaScript, Vite                            |
| Backend  | Python, FastAPI                                    |
| Database | SQLite                                             |
| AI / ML  | AI-based question generation and answer evaluation |
| Voice    | Speech recognition and speech synthesis            |
| Tools    | Git, GitHub, VS Code                               |

## 📂 Project Structure

```text
ai-mock-interview-system/
│
├── backend/
│   ├── ai_modules/
│   ├── database/
│   ├── middleware/
│   ├── routes/
│   ├── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── services/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## ⚙️ Getting Started

Follow these steps to run the project locally.

### Prerequisites

Make sure you have installed:

- [Node.js and npm](https://nodejs.org/)
- [Python 3.10 or later](https://www.python.org/)

### 1. Clone the Repository

```bash
git clone https://github.com/priyankamani007/ai-mock-interview-system.git
cd ai-mock-interview-system
```

### 2. Set Up the Backend

Open a terminal:

```powershell
cd backend

python -m venv .venv

.venv\Scripts\Activate.ps1

pip install -r requirements.txt

uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### 3. Set Up the Frontend

Open a second terminal from the project directory:

```bash
cd frontend

npm install

npm run dev
```

### 4. Open the Application

| Service              | URL                                                                  |
| -------------------- | -------------------------------------------------------------------- |
| Frontend Application | [http://localhost:5173](http://localhost:5173)                       |
| Backend API Health   | [http://localhost:8000/api/health](http://localhost:8000/api/health) |
| API Documentation    | [http://localhost:8000/docs](http://localhost:8000/docs)             |

## 🔐 Environment Configuration

Create a `.env` file inside the `backend/` directory if you need to configure environment variables.

```env
OPENAI_API_KEY=your_api_key
JWT_SECRET=your_private_secret
DATABASE_URL=sqlite:///./interviewai.db
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

**Important:** Never upload your `.env` file, API keys, passwords, or private credentials to GitHub.

The application supports built-in fallback logic when an OpenAI API key is not configured.

## 🚀 Future Improvements

- More personalized interview question recommendations.
- Enhanced interview performance analytics.
- Additional interview categories and difficulty levels.
- Improved feedback and progress tracking.

## 👩‍💻 Author

**Priyanka Manikandan**

B.Tech — Artificial Intelligence and Data Science

[GitHub](https://github.com/priyankamani007) · [LinkedIn](https://linkedin.com/in/priyanka-manikandan-594674324)

---


&#x20; ⭐ If you find this project interesting, consider giving it a star!

