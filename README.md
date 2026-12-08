# InterviewAI — Smart Mock Interview System

InterviewAI is a web app for practicing technical and resume-based interviews. It provides spoken questions and answers, interview feedback, resume parsing, progress reports, and optional camera-based facial-expression estimates.

## Requirements

- Node.js and npm
- Python 3.10 or newer

## Run locally

Start the backend and frontend in separate terminals from the project directory.

### 1. Backend API

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The backend initializes its SQLite database at `backend/interviewai.db` on startup when run from the `backend` directory.

### 2. Frontend

In a second terminal, from the project directory:

```powershell
cd frontend
npm install
npm run dev
```

Open the frontend at <http://localhost:5173>. Vite proxies `/api` requests to the backend at `http://localhost:8000`.

## Local services

- Web app: <http://localhost:5173>
- API health check: <http://localhost:8000/api/health>
- Interactive API docs: <http://localhost:8000/docs>

The API docs are served by the backend; they do not require another server.

## Configuration

The backend reads optional settings from a `.env` file in its working directory (`backend/`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | unset | Enables OpenAI-backed question generation and answer evaluation. Without it, the app uses its built-in fallback logic. |
| `JWT_SECRET` | development key | Signs authentication tokens. Set a private value outside local development. |
| `DATABASE_URL` | `sqlite:///./interviewai.db` | SQLAlchemy database connection URL. |
| `CORS_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Comma-separated allowed browser origins. |

Do not commit `.env` files or real API keys.

## Notes

- Create an account in the app to use the interview dashboard.
- Camera-based expression estimates require camera permission and are estimates of visible expressions, not a measure of a person's internal emotional state.
- For development, run the API from the `backend` directory so its default SQLite database path resolves to `backend/interviewai.db`.
