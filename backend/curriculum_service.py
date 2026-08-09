import json
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WORKSPACE_ROOT = os.path.dirname(BASE_DIR)
DATA_FILE = os.path.join(BASE_DIR, "data", "curriculum.json")
FALLBACK_FRONTEND = os.path.join(WORKSPACE_ROOT, "frontend", "curriculum.json")

def load_curriculum():
    # Primary: backend/data/curriculum.json
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, "r", encoding="utf-8") as file:
            return json.load(file)

    # Fallback: frontend/curriculum.json (workspace's frontend artifact)
    if os.path.exists(FALLBACK_FRONTEND):
        with open(FALLBACK_FRONTEND, "r", encoding="utf-8") as file:
            return json.load(file)

    return {"modules": [], "days": []}

def get_day(day_number):
    curriculum = load_curriculum()
    days = curriculum.get("days", [])
    for day in days:
        if day.get("day") == day_number:
            return day
    return None

def get_module_for_day(day_number):
    curriculum = load_curriculum()
    modules = curriculum.get("modules", [])
    for module in modules:
        day_range = module.get("days", [])
        if len(day_range) == 2 and day_range[0] <= day_number <= day_range[1]:
            return module
    return None