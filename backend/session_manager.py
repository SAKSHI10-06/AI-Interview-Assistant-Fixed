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
        "isFollowup": False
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

def delete_session(session_id):
    if session_id in sessions:
        del sessions[session_id]