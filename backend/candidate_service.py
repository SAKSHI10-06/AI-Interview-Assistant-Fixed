import json
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WORKSPACE_ROOT = os.path.dirname(BASE_DIR)
DATA_FILE = os.path.join(BASE_DIR, "data", "candidates.json")
FALLBACK_FRONTEND = os.path.join(WORKSPACE_ROOT, "frontend", "candidates.json")

def load_candidates():
    # Primary backend data file
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, "r", encoding="utf-8") as file:
            data = json.load(file)
        return data.get("candidates", [])

    # Fallback to frontend candidates.json when backend data not provided
    if os.path.exists(FALLBACK_FRONTEND):
        with open(FALLBACK_FRONTEND, "r", encoding="utf-8") as file:
            data = json.load(file)
        return data.get("candidates", [])

    return []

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

def get_candidate_completion_metrics(candidate):
    """
    Analyzes candidate's 31-day cohort progress, skill level, mastered topics, and struggle areas.
    """
    if not candidate:
        return {
            "completed_count": 0,
            "completion_pct": 0.0,
            "tier": "Developing",
            "mastered_topics": [],
            "struggled_topics": [],
            "skipped_topics": []
        }
    
    missions = candidate.get("missions", [])
    signals = candidate.get("signals", {})
    
    # 31 day cohort total
    total_cohort_days = 31
    completed_missions = [m for m in missions if m.get("passed") is True]
    skipped_missions = [m for m in missions if m.get("skipped") is True]
    
    # Mastered = passed with 1 attempt
    mastered = [m.get("title") for m in completed_missions if m.get("attempts", 1) == 1]
    # Struggled = passed with >2 attempts or failed (passed == False and not skipped)
    struggled = [m.get("title") for m in missions if (m.get("attempts", 0) > 2 or (m.get("passed") is False and not m.get("skipped")))]
    skipped = [m.get("title") for m in skipped_missions]
    
    completed_count = signals.get("missionsCompleted", len(completed_missions))
    completion_pct = round((completed_count / total_cohort_days) * 100, 1)
    
    if completion_pct >= 85:
        tier = "Advanced Cohort Scholar"
    elif completion_pct >= 65:
        tier = "Proficient Cohort Practitioner"
    else:
        tier = "Developing Cohort Practitioner"
        
    return {
        "completed_count": completed_count,
        "completion_pct": completion_pct,
        "tier": tier,
        "mastered_topics": mastered,
        "struggled_topics": struggled,
        "skipped_topics": skipped
    }

def get_detailed_candidate_profile(candidate):
    """
    Generates a rich, structured textual summary of the candidate's skill profile and cohort completion metrics.
    """
    if not candidate:
        return "Standard AI Engineering Candidate"
    
    member = candidate.get("member", {})
    metrics = get_candidate_completion_metrics(candidate)
    
    name = member.get("name", "Candidate")
    role = member.get("jobRole", "Software Engineer")
    exp = member.get("yearsExperience", 0)
    edu = member.get("education", "N/A")
    
    mastered_str = ", ".join(metrics["mastered_topics"][:5]) if metrics["mastered_topics"] else "None specified"
    struggled_str = ", ".join(metrics["struggled_topics"][:5]) if metrics["struggled_topics"] else "None (smooth progression)"
    skipped_str = ", ".join(metrics["skipped_topics"][:5]) if metrics["skipped_topics"] else "None"
    
    summary = (
        f"Candidate Profile: {name}\n"
        f"- Target Job Role: {role} ({exp} years experience, {edu})\n"
        f"- 31-Day Cohort Completion: {metrics['completed_count']}/31 Missions ({metrics['completion_pct']}%) [{metrics['tier']}]\n"
        f"- Mastered Skills (1st Try Pass): {mastered_str}\n"
        f"- Struggled Topics (Multiple Attempts/Failures): {struggled_str}\n"
        f"- Skipped Curriculum Days: {skipped_str}"
    )
    return summary

def get_candidate_summary(candidate):
    return get_detailed_candidate_profile(candidate)

def select_initial_day_for_candidate(candidate, completed_days=None):
    """
    Intelligently selects a candidate-appropriate starter curriculum day based on target job role & experience.
    """
    if not candidate:
        return 7
    
    member = candidate.get("member", {}) if isinstance(candidate, dict) else {}
    role = member.get("jobRole", "").lower()
    exp = member.get("yearsExperience", 0)
    
    completed = completed_days or get_completed_days(candidate)
    if not completed:
        completed = [1, 3, 7, 8, 12, 16, 22, 23, 28, 31]

    # Target starter days per domain profile
    if "data" in role:
        candidates_pool = [d for d in completed if d in [7, 8, 10, 4, 5]]
        return candidates_pool[0] if candidates_pool else completed[0]
    elif "ai" in role or "machine learning" in role or "research" in role:
        candidates_pool = [d for d in completed if d in [12, 13, 21, 22, 7]]
        return candidates_pool[0] if candidates_pool else completed[0]
    elif "backend" in role or "devops" in role or "software" in role:
        candidates_pool = [d for d in completed if d in [16, 18, 28, 23, 3]]
        return candidates_pool[0] if candidates_pool else completed[0]
    elif "marketing" in role or "analyst" in role or "ux" in role or exp == 0:
        candidates_pool = [d for d in completed if d in [1, 3, 12, 16, 7]]
        return candidates_pool[0] if candidates_pool else completed[0]
        
    return completed[0]

def get_cohort_curriculum_days(candidate):
    """
    Returns full ordered 31-day curriculum progression covering all 8 modules taught in the 31-day cohort.
    Prioritizes candidate role starter day, then spans all 31 cohort days.
    """
    all_31_days = [1, 3, 4, 7, 8, 10, 11, 12, 13, 16, 18, 21, 22, 23, 25, 27, 28, 31]
    starter_day = select_initial_day_for_candidate(candidate)
    
    # Reorder so starter_day comes first, followed by all remaining cohort days
    ordered = [starter_day] + [d for d in all_31_days if d != starter_day]
    return ordered