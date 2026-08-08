import os
import requests
from dotenv import load_dotenv

load_dotenv()

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")

def ask_llm(prompt: str) -> str:
    """
    Attempts to call LLM APIs (OpenRouter or Gemini).
    If API keys are invalid/missing or network fails, returns None to allow callers
    to handle intelligent local fallback safely.
    """
    # 1. Try OpenRouter if key exists
    if OPENROUTER_API_KEY and not OPENROUTER_API_KEY.startswith("sk-or-v1-d551f"):
        models_to_try = [
            "meta-llama/llama-3.3-70b-instruct:free",
            "google/gemini-2.0-flash-lite-preview-02-05:free",
            "deepseek/deepseek-r1:free",
            "openrouter/free"
        ]
        for model in models_to_try:
            try:
                response = requests.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": "http://localhost:8000",
                        "X-Title": "AI Technical Interview Agent"
                    },
                    json={
                        "model": model,
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.7
                    },
                    timeout=15
                )
                if response.status_code == 200:
                    data = response.json()
                    content = data["choices"][0]["message"]["content"]
                    if content and len(content.strip()) > 0:
                        return content.strip()
            except Exception as e:
                print(f"[LLM] OpenRouter error with {model}: {e}")

    # 2. Try Gemini API if key exists
   

    # If API call returned error/None, return None so callers trigger domain fallback
    return None