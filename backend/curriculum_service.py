import json
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(BASE_DIR, "data", "curriculum.json")

def load_curriculum():
    if not os.path.exists(DATA_FILE):
        return {"modules": [], "days": []}
    with open(DATA_FILE, "r", encoding="utf-8") as file:
        data = json.load(file)
    return data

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