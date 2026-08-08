import json
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(BASE_DIR, "data", "candidates.json")

def load_candidates():
    if not os.path.exists(DATA_FILE):
        return []
    with open(DATA_FILE, "r", encoding="utf-8") as file:
        data = json.load(file)
    return data.get("candidates", [])

def get_candidate(candidate_input):
    if isinstance(candidate_input, dict):
        return candidate_input
    
    candidates = load_candidates()
    for candidate in candidates:
        if candidate.get("member", {}).get("id") == candidate_input:
            return candidate
    return None

def get_completed_days(candidate):
    if not candidate:
        return []
    completed_days = []
    missions = candidate.get("missions", [])
    for mission in missions:
        if mission.get("passed") is True:
            completed_days.append(mission["day"])
    return completed_days

def get_candidate_summary(candidate):
    if not candidate:
        return "Standard AI Engineering Candidate"
    member = candidate.get("member", {})
    signals = candidate.get("signals", {})
    missions = candidate.get("missions", [])
    
    completed = [m for m in missions if m.get("passed")]
    skipped = [m for m in missions if m.get("skipped")]
    high_attempts = [m for m in missions if m.get("attempts", 0) > 2]
    
    summary = (
        f"Candidate: {member.get('name', 'Candidate')} | Role: {member.get('jobRole', 'Engineer')} | "
        f"Experience: {member.get('yearsExperience', 0)} years | Education: {member.get('education', 'N/A')}\n"
        f"Completed Missions: {len(completed)}, Skipped: {len(skipped)}, High-Attempt Missions: {[m.get('title') for m in high_attempts]}"
    )
    return summary