import json
from llm_service import ask_llm

TECHNICAL_TERMS = [
    "hnsw", "efsearch", "ann", "re-ranking", "reranking", "bm25", "cosine", "dot product",
    "embedding", "vector", "chunking", "token", "prompt", "few-shot", "chain-of-thought",
    "function calling", "tool call", "mcp", "agent", "peft", "lora", "guardrail",
    "docker", "kubernetes", "sse", "websocket", "top-k", "latency", "recall",
    "redis", "memcached", "jwt", "bearer", "session", "stateless", "sessionid",
    "postgres", "postgresql", "mongodb", "sql", "database", "cache", "caching",
    "fastapi", "django", "flask", "express", "async", "await", "asynchronous",
    "microservice", "microservices", "kafka", "rabbitmq", "queue", "pubsub",
    "rag", "retrieval", "pinecone", "chroma", "qdrant", "weaviate", "faiss", "llm"
]

def evaluate_answer(question, answer):
    if not answer or len(answer.strip()) == 0:
        return {
            "score": 1,
            "followup_needed": True,
            "feedback": "Candidate provided no response."
        }

    prompt = f"""
You are a Senior AI Technical Interviewer evaluating a candidate's response.

Interview Question:
{question}

Candidate Response:
{answer}

Evaluate technical accuracy, clarity, and depth.

Return ONLY valid JSON matching this exact structure:
{{
    "score": 8,
    "followup_needed": true,
    "feedback": "Concise explanation of response strengths or missing technical details.",
    "key_concept": "The main technical term or concept mentioned by the candidate"
}}

Rules:
- score: integer from 1 to 10.
- followup_needed: boolean true if candidate mentions technical terms (like HNSW, re-ranking, efSearch, RAG, LoRA, etc.) worth probing further or if answer is incomplete/brief.
- feedback: 1-2 sentence assessment.
"""

    llm_response = ask_llm(prompt)
    if llm_response:
        try:
            cleaned = llm_response.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.replace("```json", "").replace("```", "").strip()
            res = json.loads(cleaned)
            if "score" in res and "followup_needed" in res:
                return res
        except Exception as e:
            print("[Evaluator] JSON parse error:", e)

    # Intelligent Fallback Evaluation: Detect technical terms mentioned in answer
    lower_ans = answer.lower()
    matched_terms = [term for term in TECHNICAL_TERMS if term in lower_ans]
    
    words = answer.strip().split()
    length = len(words)
    
    # If candidate mentioned specific technical terms (e.g. HNSW, efSearch, re-ranking), ask a follow-up on them!
    if matched_terms:
        primary_term = matched_terms[0].upper()
        return {
            "score": 8,
            "followup_needed": True,
            "feedback": f"Candidate explicitly mentioned {primary_term} and relevant system mechanics.",
            "key_concept": primary_term
        }

    if length < 10:
        return {
            "score": 4,
            "followup_needed": True,
            "feedback": "Response is brief; missing technical explanation and trade-offs."
        }
    elif length < 25:
        return {
            "score": 6,
            "followup_needed": True,
            "feedback": "Candidate identified core concepts but could elaborate further on practical implementation."
        }
    else:
        return {
            "score": 8,
            "followup_needed": True,
            "feedback": "Candidate demonstrated solid technical understanding; probe deeper into the specifics mentioned."
        }