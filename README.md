# 🤖 AI Interview Assistant

An intelligent, full-stack AI-powered interview platform built for technical and domain-based candidate assessments, featuring real-time evaluation, dynamic follow-ups, and comprehensive feedback generation.

---

## 🌟 Features

- **Dynamic Questioning & Follow-ups**: Evaluates responses in real-time and dynamically adapts follow-up questions.
- **Automated Feedback Engine**: Generates detailed candidate scorecards, strengths, and areas of improvement.
- **Curriculum & Candidate Management**: Structured module-based assessment workflows.
- **Interactive Modern UI**: Clean Next.js dashboard for interviewers and candidates.
- **FastAPI Backend**: Asynchronous python backend powered by LLMs (via OpenRouter).

---

## 🏗️ Project Architecture

```
AI_interview_assistant/
├── backend/                  # FastAPI Application
│   ├── app.py                # Main server entrypoint
│   ├── interview_engine.py   # Core interview flow logic
│   ├── feedback_engine.py    # Candidate evaluation engine
│   ├── followup_engine.py    # Dynamic follow-up generation
│   ├── llm_service.py        # LLM integration layer
│   └── requirements.txt      # Python dependencies
├── frontend/                 # Next.js Application
│   ├── src/                  # React components & pages
│   └── package.json          # Frontend dependencies
├── start.ps1                 # Powershell setup & launcher
└── run.bat                   # Batch execution launcher
```

---

## 🚀 Getting Started

### Prerequisites

- **Python**: `^3.10`
- **Node.js**: `^18.0`
- **OpenRouter API Key** (or LLM API provider)

### Setup & Running

#### 1. Backend Setup

```bash
cd backend
python -m venv venv
# On Windows:
venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in `backend/`:
```env
OPENROUTER_API_KEY=your_api_key_here
```

Run the backend server:
```bash
python app.py
```

#### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

---

## 📜 License

MIT License
