# Session Manager for tracking interview sessions in memory

sessions = {}

def create_session(session_id, candidate_data):
    """
    candidate_data can be a candidate dictionary or candidate_id string.
    Always resets session state to 0 for a clean new interview session.
    """
    sessions[session_id] = {
        "candidate": candidate_data,
        "candidateId": candidate_data.get("member", {}).get("id") if isinstance(candidate_data, dict) else candidate_data,
        "questionCount": 0,
        "currentDayIndex": 0,
        "daysCovered": [],
        "history": [],
        "isFollowup": False,
        "status": "active",
        "readinessScore": None,
    }
    return sessions[session_id]

def get_session(session_id):
    return sessions.get(session_id)

def add_question(session_id, question, day_number=None, is_followup=False):
    session = sessions.get(session_id)
    if session:
        session["history"].append({
            "day": day_number,
            "question": question,
            "answer": "",
            "isFollowup": is_followup,
            "evaluation": None
        })
        session["questionCount"] += 1
        session["isFollowup"] = is_followup
        if day_number is not None and day_number not in session["daysCovered"]:
            session["daysCovered"].append(day_number)

def add_answer(session_id, answer, evaluation=None):
    session = sessions.get(session_id)
    if session and session["history"]:
        session["history"][-1]["answer"] = answer
        if evaluation:
            session["history"][-1]["evaluation"] = evaluation

def next_day(session_id):
    session = sessions.get(session_id)
    if session:
        session["currentDayIndex"] += 1

def get_current_day_index(session_id):
    session = sessions.get(session_id)
    if session:
        return session.get("currentDayIndex", 0)
    return 0

def get_history(session_id):
    session = sessions.get(session_id)
    if session:
        return session.get("history", [])
    return []

def complete_session(session_id):
    """Mark a session complete and return its readiness score from live evaluations."""
    session = sessions.get(session_id)
    if not session:
        return None

    evaluated_scores = [
        item["evaluation"].get("score", 0)
        for item in session.get("history", [])
        if isinstance(item.get("evaluation"), dict)
    ]
    maximum_points = max(8, len(session.get("history", []))) * 10
    readiness_score = round((sum(evaluated_scores) / maximum_points) * 100) if evaluated_scores else 0
    session["status"] = "completed"
    session["readinessScore"] = readiness_score
    return session

def get_completed_session_metrics():
    """Aggregate unique completed candidates from runtime-only interview sessions."""
    completed_by_candidate = {}
    for session in sessions.values():
        candidate_id = session.get("candidateId")
        if session.get("status") == "completed" and candidate_id:
            completed_by_candidate[candidate_id] = session.get("readinessScore", 0)

    scores = list(completed_by_candidate.values())
    return {
        "completedInterviews": len(completed_by_candidate),
        "avgPassRate": round(sum(scores) / len(scores), 1) if scores else 0,
    }

def delete_session(session_id):
    if session_id in sessions:
        del sessions[session_id]
