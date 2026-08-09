from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Union, Dict, Any
import json
from pathlib import Path
import os

from candidate_service import (
    load_candidates,
    get_candidate,
    get_completed_days,
    get_candidate_completion_metrics,
    select_initial_day_for_candidate,
    get_cohort_curriculum_days
)
from curriculum_service import load_curriculum, get_day
from session_manager import (
    create_session,
    get_session,
    add_question,
    add_answer,
    next_day,
    get_current_day_index,
    get_history,
    complete_session,
    get_completed_session_metrics,
)
from interview_engine import generate_question
from evaluator import evaluate_answer
from followup_engine import generate_followup
from feedback_engine import generate_feedback

app = FastAPI(title="AI Technical Interview Agent Backend")

# Configure CORS allowed origins via environment variable for deployment flexibility.
# FASTAPI_ALLOWED_ORIGINS should be a comma-separated list, e.g.:
# FASTAPI_ALLOWED_ORIGINS="http://localhost:8000,http://127.0.0.1:8000"
allowed_origins_env = os.getenv("FASTAPI_ALLOWED_ORIGINS")
if allowed_origins_env:
    allowed_origins = [o.strip() for o in allowed_origins_env.split(",") if o.strip()]
else:
    # sensible local defaults (frontend may run on 8000 locally)
    allowed_origins = ["http://localhost:8000", "http://127.0.0.1:8000", "http://localhost:3000", "http://127.0.0.1:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class InterviewRequest(BaseModel):
    sessionId: str
    candidate: Optional[Union[Dict[str, Any], str]] = None
    candidateId: Optional[str] = None
    message: Optional[str] = None
    forceEnd: Optional[bool] = False

def get_day_title_str(day_number: int) -> str:
    day_obj = get_day(day_number)
    if day_obj and day_obj.get("title"):
        return f"Day {day_number}: {day_obj.get('title')}"
    return f"Day {day_number}"

@app.get("/")
def home():
    return {"message": "AI Technical Interview Agent Backend is Running 🚀"}

@app.get("/api/cohort-stats")
def cohort_stats():
    """Return aggregate mission completion metrics for the current cohort."""
    base_dir = Path(__file__).resolve().parent
    workspace_root = base_dir.parent
    candidate_data_files = [
        workspace_root / "data" / "candidate_profiles.json",
        base_dir / "data" / "candidate_profiles.json",
        workspace_root / "frontend" / "candidates.json",
    ]
    profiles_file = next((path for path in candidate_data_files if path.is_file()), None)
    if profiles_file is None:
        raise HTTPException(status_code=404, detail="Candidate profiles file was not found")
    try:
        with profiles_file.open("r", encoding="utf-8") as file:
            payload = json.load(file)
    except json.JSONDecodeError as error:
        raise HTTPException(status_code=500, detail="Candidate profiles file contains invalid JSON") from error

    candidates = payload.get("candidates", payload if isinstance(payload, list) else [])
    total_candidates = len(candidates)
    session_metrics = get_completed_session_metrics()
    completed_interviews = min(session_metrics["completedInterviews"], total_candidates)
    return {
        "totalCandidates": total_candidates,
        "avgPassRate": session_metrics["avgPassRate"],
        "completedInterviews": completed_interviews,
        "pendingInterviews": total_candidates - completed_interviews,
    }

@app.get("/api/candidates")
def list_candidates():
    return {"candidates": load_candidates()}

@app.get("/api/curriculum")
def view_curriculum():
    return load_curriculum()

@app.post("/api/interview")
def interview(request: InterviewRequest):
    session_id = request.sessionId
    session = get_session(session_id)

    raw_candidate = request.candidate or request.candidateId

    # -------------------------------------------------------------
    # 0. FORCE END PATTERN
    # -------------------------------------------------------------
    if request.forceEnd is True:
        history = session.get("history", []) if session else []
        q_count = session.get("questionCount", 0) if session else 0
        d_covered = session.get("daysCovered", []) if session else []
        feedback = generate_feedback(history)
        complete_session(session_id)
        return {
            "reply": "🏁 **Interview Ended.** Thank you for completing the technical interview! Your feedback scorecard has been generated.",
            "done": True,
            "feedback": feedback,
            "meta": {
                "questionCount": q_count,
                "daysCovered": d_covered
            }
        }

    # -------------------------------------------------------------
    # 1. INITIALIZE / START INTERVIEW SESSION
    # -------------------------------------------------------------
    if session is None or (raw_candidate is not None and (request.message is None or request.message.strip() == "")):
        candidate_obj = get_candidate(raw_candidate) or (load_candidates()[0] if load_candidates() else None)
        
        if not candidate_obj:
            return {"reply": "Candidate profile not found.", "done": True}

        session = create_session(session_id, candidate_obj)
        completed_days = get_completed_days(candidate_obj)
        if not completed_days:
            completed_days = [1, 3, 7, 8, 12, 16, 22, 23, 28, 31]

        first_day_num = select_initial_day_for_candidate(candidate_obj, completed_days)
        first_question = generate_question(candidate_obj, first_day_num, history=[])

        add_question(session_id, first_question, day_number=first_day_num, is_followup=False)

        candidate_metrics = get_candidate_completion_metrics(candidate_obj)
        candidate_name = candidate_obj.get("member", {}).get("name", "Candidate")
        title_tag = get_day_title_str(first_day_num)
        greeting = f"Welcome {candidate_name} to your AI Engineering Technical Interview.\n\n[{title_tag}]\n{first_question}"

        return {
            "reply": greeting,
            "done": False,
            "meta": {
                "questionCount": session.get("questionCount", 1),
                "daysCovered": session.get("daysCovered", [first_day_num]),
                "currentDayTitle": title_tag,
                "candidateMetrics": candidate_metrics
            }
        }

    # -------------------------------------------------------------
    # 2. CONVERSATION TURN
    # -------------------------------------------------------------
    history = session.get("history", [])
    if not history:
        return {"reply": "Session error: no active question found.", "done": True}

    last_turn = history[-1]
    last_question = last_turn.get("question", "")
    candidate_answer = request.message or ""

    # Evaluate candidate answer
    eval_result = evaluate_answer(last_question, candidate_answer)
    add_answer(session_id, candidate_answer, evaluation=eval_result)

    question_count = session.get("questionCount", 0)
    days_covered = session.get("daysCovered", [])
    candidate_obj = get_candidate(session.get("candidate")) or load_candidates()[0]
    cohort_days = get_cohort_curriculum_days(candidate_obj)

    # -------------------------------------------------------------
    # 3. CHECK END OF INTERVIEW CONDITION (Min 8 Qs AND >= 4 Days)
    # -------------------------------------------------------------
    if question_count >= 8 and len(days_covered) >= 4:
        feedback = generate_feedback(session.get("history", []))
        complete_session(session_id)
        return {
            "reply": "Thank you for completing the AI Engineering Technical Interview! Here is your comprehensive evaluation feedback report.",
            "done": True,
            "feedback": feedback,
            "meta": {
                "questionCount": question_count,
                "daysCovered": days_covered
            }
        }

    # -------------------------------------------------------------
    # 4. ADAPTIVE FOLLOW-UP QUESTION
    # -------------------------------------------------------------
    ack_msg = eval_result.get("ack_message", "").strip()

    if eval_result.get("followup_needed") and not last_turn.get("isFollowup") and question_count < 8:
        followup_q = generate_followup(last_question, candidate_answer, eval_result.get("feedback", ""))
        current_day_num = last_turn.get("day")
        add_question(session_id, followup_q, day_number=current_day_num, is_followup=True)
        title_tag = get_day_title_str(current_day_num) if current_day_num else None
        
        if ack_msg:
            reply_text = f"{ack_msg}\n\n[{title_tag}]\n{followup_q}" if title_tag else f"{ack_msg}\n\n{followup_q}"
        else:
            intro = f"Got it! Staying on {title_tag}, let's dive deeper into this:" if title_tag else "Got it! Let's dive deeper:"
            reply_text = f"{intro}\n\n[{title_tag}]\n{followup_q}" if title_tag else f"{intro}\n\n{followup_q}"

        return {
            "reply": reply_text,
            "done": False,
            "meta": {
                "questionCount": session.get("questionCount", question_count + 1),
                "daysCovered": days_covered,
                "currentDayTitle": title_tag
            }
        }

    # -------------------------------------------------------------
    # 5. ADVANCE TO NEXT CURRICULUM DAY QUESTION
    # -------------------------------------------------------------
    prev_day_num = last_turn.get("day")
    prev_title = get_day_title_str(prev_day_num) if prev_day_num else None

    next_day(session_id)
    current_index = get_current_day_index(session_id)

    if current_index >= len(cohort_days):
        if question_count >= 8:
            feedback = generate_feedback(session.get("history", []))
            complete_session(session_id)
            return {
                "reply": "Interview completed! Here is your evaluation feedback.",
                "done": True,
                "feedback": feedback,
                "meta": {
                    "questionCount": question_count,
                    "daysCovered": days_covered
                }
            }
        current_index = current_index % len(cohort_days)

    next_day_num = cohort_days[current_index]
    next_q = generate_question(candidate_obj, next_day_num, history=session.get("history", []))
    add_question(session_id, next_q, day_number=next_day_num, is_followup=False)
    next_title = get_day_title_str(next_day_num)

    prefix = ack_msg if ack_msg else "Understood!"
    if prev_title and prev_title != next_title:
        transition = f"That concludes our discussion on {prev_title}. Let's move on to our next topic: **{next_title}**."
    else:
        transition = f"Let's move on to our next topic: **{next_title}**."

    reply_text = f"{prefix} {transition}\n\n[{next_title}]\n{next_q}"

    return {
        "reply": reply_text,
        "done": False,
        "meta": {
            "questionCount": session.get("questionCount", question_count + 1),
            "daysCovered": session.get("daysCovered", days_covered),
            "currentDayTitle": next_title
        }
    }


if __name__ == "__main__":
    # Allow running the backend directly for local development: python app.py
    import uvicorn

    port = int(os.getenv("PORT", os.getenv("FASTAPI_PORT", "8001")))
    host = os.getenv("HOST", "0.0.0.0")
    print(f"Starting uvicorn on {host}:{port} (uvicorn app:app --host {host} --port {port})")
    uvicorn.run("app:app", host=host, port=port, log_level="info")
