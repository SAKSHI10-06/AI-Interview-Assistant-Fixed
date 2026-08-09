import os
import requests
from dotenv import load_dotenv

load_dotenv()

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")

def ask_llm(prompt: str) -> str:
    """
    Attempts to call LLM APIs (Gemini or OpenRouter).
    If API keys are invalid/missing or network fails, returns None to allow callers
    to handle intelligent local fallback safely.
    """
    # 1. Try Gemini API if key exists
    if GEMINI_API_KEY:
        gemini_models = ["gemini-2.0-flash", "gemini-1.5-flash", "gemini-1.5-pro"]
        for model_name in gemini_models:
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={GEMINI_API_KEY}"
                headers = {"Content-Type": "application/json"}
                payload = {
                    "contents": [{
                        "parts": [{"text": prompt}]
                    }]
                }
                response = requests.post(url, headers=headers, json=payload, timeout=8)
                if response.status_code == 200:
                    data = response.json()
                    candidates = data.get("candidates", [])
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts", [])
                        if parts:
                            text = parts[0].get("text", "").strip()
                            if text:
                                return text
            except Exception as e:
                print(f"[LLM] Gemini API error with {model_name}: {e}")

    # 2. Try OpenRouter if key exists
    if OPENROUTER_API_KEY:
        models_to_try = [
            "google/gemini-2.0-flash-lite-preview-02-05:free",
            "meta-llama/llama-3.3-70b-instruct:free",
            "deepseek/deepseek-r1:free",
            "qwen/qwen-2.5-72b-instruct:free",
            "openrouter/free"
        ]
        for model in models_to_try:
            try:
                frontend_origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:8000")
                response = requests.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": frontend_origin,
                        "X-Title": "AI Technical Interview Agent"
                    },
                    json={
                        "model": model,
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.7
                    },
                    timeout=10
                )
                if response.status_code == 200:
                    data = response.json()
                    choices = data.get("choices", [])
                    if choices:
                        content = choices[0].get("message", {}).get("content", "")
                        if content and len(content.strip()) > 0:
                            return content.strip()
                elif response.status_code == 401:
                    print(f"[LLM] OpenRouter authentication failed (401 invalid key). Falling back to local domain engine.")
                    break
            except Exception as e:
                print(f"[LLM] OpenRouter error with {model}: {e}")

    # If API call returned error/None, return None so callers trigger domain fallback
    return None