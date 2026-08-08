import json
import re
from llm_service import ask_llm

TECHNICAL_TERMS = [
    # Vector Search & Retrieval
    "hnsw", "efsearch", "ann", "re-ranking", "reranking", "bm25", "cosine", "dot product",
    "embedding", "embeddings", "vector", "vectors", "vector db", "chunking", "token", "tokens",
    "pinecone", "chroma", "chromadb", "qdrant", "weaviate", "faiss", "milvus", "rag", "retrieval",
    
    # Prompt Engineering & LLM Core
    "prompt", "prompts", "few-shot", "chain-of-thought", "cot", "system prompt", "guardrail",
    "guardrails", "function calling", "tool call", "mcp", "model context protocol", "agent",
    "agents", "langchain", "llamaindex", "peft", "lora", "qlora", "fine-tuning", "finetuning",
    "ollama", "qwen", "copilot", "cline", "gpt", "llama", "claude", "gemini",
    
    # Backend & Production Tooling
    "docker", "dockerfile", "kubernetes", "k8s", "sse", "server-sent events", "websocket",
    "websockets", "top-k", "latency", "recall", "throughput", "redis", "memcached", "jwt",
    "bearer", "session", "sessions", "stateless", "sessionid", "postgres", "postgresql",
    "mongodb", "sql", "database", "cache", "caching", "fastapi", "django", "flask", "express",
    "async", "await", "asynchronous", "event loop", "microservice", "microservices", "kafka",
    "rabbitmq", "queue", "pubsub", "pydantic", "openapi", "ci/cd", "github actions", "tracing",
    "observability", "opentelemetry", "prometheus", "grafana"
]

EVASIVE_PATTERNS = [
    "don't know", "dont know", "do not know", "idk", "no idea", "not sure", "unfamiliar",
    "pata nahi", "nahi pata", "mujhe nahi", "samajh nahi", "kya hai", "tell me", "give me the answer",
    "skip", "pass", "whatever", "idkk", "no cloe", "no clue", "can you explain", "what is this",
    "you tell me", "don't understand", "dont understand", "no experience", "haven't used"
]

def is_copy_paste(question, answer):
    q_words = set(re.findall(r'\w+', question.lower()))
    a_words = set(re.findall(r'\w+', answer.lower()))
    if not q_words or not a_words or len(a_words) < 5:
        return False
    overlap = len(q_words.intersection(a_words)) / len(a_words)
    return overlap > 0.70

def is_gibberish(answer):
    clean = re.sub(r'\s+', '', answer.lower())
    if len(clean) < 3:
        return False
    if re.search(r'(.)\1{4,}', clean):
        return True
    gibberish_strings = ["asdf", "qwerty", "zxcv", "12345", "test123", "aaaa", "zzzz"]
    if any(g in clean for g in gibberish_strings) and len(clean) < 20:
        return True
    return False

def evaluate_answer(question, answer):
    """
    Evaluates candidate response for technical correctness, clarity, and depth.
    Extracts key concepts for adaptive follow-up probing while rejecting evasive, copy-pasted, or gibberish inputs.
    """
    if not answer or len(answer.strip()) == 0:
        return {
            "score": 1,
            "followup_needed": False,
            "is_evasive": True,
            "feedback": "Candidate provided no response.",
            "key_concept": "N/A",
            "ack_message": "No response provided. That's fine—let's move on to the next topic."
        }

    lower_ans = answer.lower().strip()

    # 1. Anti-Exploit Check: Gibberish / Keyboard Smash
    if is_gibberish(answer):
        return {
            "score": 1,
            "followup_needed": False,
            "is_evasive": True,
            "feedback": "Candidate response appears to be random non-technical characters.",
            "key_concept": "Invalid Input",
            "ack_message": "That response didn't seem related to our technical topic, but no problem! Let's move forward."
        }

    # 2. Anti-Exploit Check: Question Copy-Paste
    if is_copy_paste(question, answer):
        return {
            "score": 1,
            "followup_needed": False,
            "is_evasive": True,
            "feedback": "Candidate repeated the interview question text instead of providing an original technical answer.",
            "key_concept": "Question Repetition",
            "ack_message": "It looks like the question was repeated without an answer, but let's move on to the next area."
        }

    # 3. Anti-Exploit Check: Evasive / Unsure Response ("idk", "don't know", "pata nahi")
    has_evasive_phrase = any(ep in lower_ans for ep in EVASIVE_PATTERNS)
    if has_evasive_phrase:
        return {
            "score": 2,
            "followup_needed": False,
            "is_evasive": True,
            "feedback": "Candidate indicated lack of familiarity or gave an evasive answer.",
            "key_concept": "Unfamiliar Topic",
            "ack_message": "No problem at all! It's completely fine if you're not familiar with that specific detail."
        }

    prompt = f"""
You are a Senior AI Technical Interview Evaluator analyzing a candidate's response.

Interview Question:
{question}

Candidate Response (may contain English or Hinglish technical explanations):
{answer}

Evaluate technical accuracy, practical depth, trade-off awareness, and clarity.

Return ONLY valid JSON matching this exact structure:
{{
    "score": 8,
    "followup_needed": true,
    "is_evasive": false,
    "feedback": "Concise 1-2 sentence assessment highlighting key technical strengths or missing details.",
    "key_concept": "Specific technical tool, mechanism, or term mentioned by candidate (e.g., HNSW, Redis, LoRA, MCP, FastAPI, RAG, etc.)",
    "ack_message": "Optional brief polite 1-sentence acknowledgment if candidate expressed uncertainty or answered off-topic, otherwise empty string ''"
}}

Scoring Rules:
- score: integer from 1 (unrelated/empty) to 10 (exceptionally detailed, metric-backed technical answer).
- followup_needed: true if candidate mentions specific tools/terms worth probing further.
- is_evasive: true if candidate expresses uncertainty or does not answer the core question.
- key_concept: exact technical term extracted from candidate's answer.
"""

    llm_response = ask_llm(prompt)
    if llm_response:
        try:
            cleaned = llm_response.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.replace("```json", "").replace("```", "").strip()
            res = json.loads(cleaned)
            if "score" in res and "followup_needed" in res:
                if res.get("is_evasive") and not res.get("ack_message"):
                    res["ack_message"] = "No problem at all! That's fine—let's move on."
                return res
        except Exception as e:
            print("[Evaluator] JSON parse error:", e)

    # High-Precision Domain Fallback Evaluator (analyzes tech keywords & depth ONLY for valid answers)
    matched_terms = [term for term in TECHNICAL_TERMS if term in lower_ans]
    words = answer.strip().split()
    length = len(words)
    
    if matched_terms:
        primary_term = matched_terms[0].upper()
        # Scale score based on response depth
        score = 9 if length >= 25 else 8 if length >= 12 else 7
        return {
            "score": score,
            "followup_needed": True,
            "is_evasive": False,
            "feedback": f"Candidate explicitly referenced {primary_term} and relevant system mechanics.",
            "key_concept": primary_term
        }

    if length < 10:
        return {
            "score": 4,
            "followup_needed": True,
            "is_evasive": False,
            "feedback": "Response is brief; missing technical explanation and implementation trade-offs.",
            "key_concept": "General Implementation"
        }
    elif length < 25:
        return {
            "score": 6,
            "followup_needed": True,
            "is_evasive": False,
            "feedback": "Candidate identified high-level concepts but could elaborate further on edge-case handling.",
            "key_concept": "System Design"
        }
    else:
        return {
            "score": 8,
            "followup_needed": True,
            "is_evasive": False,
            "feedback": "Candidate demonstrated solid technical understanding; probe deeper into the specifics mentioned.",
            "key_concept": "Architecture"
        }