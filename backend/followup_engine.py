import re
from llm_service import ask_llm

STOP_WORDS = {
    # Common English words & verbs
    "about", "there", "their", "which", "would", "could", "should", "because", "system",
    "using", "first", "other", "think", "really", "actually", "basically", "specifically",
    "working", "project", "implemented", "implementing", "doing", "makes", "making", "build",
    "building", "solution", "approach", "method", "stuff", "thing", "things", "value",
    "values", "level", "levels", "point", "points", "check", "checking", "called", "calling",
    "create", "created", "store", "stored", "using", "useful", "simple", "better", "great",
    "where", "these", "those", "after", "before", "while", "during", "under", "above",
    "answer", "response", "mentioned", "regards", "regarding", "question", "questions",
    
    # Common Hinglish / Hindi words
    "mene", "meri", "mera", "mere", "hoga", "hogi", "hoge", "karna", "karke", "karenge",
    "karo", "sabse", "phir", "bhi", "par", "pehle", "saath", "lekin", "agar", "isliye",
    "kyunki", "kya", "kaise", "kahan", "jaise", "kisi", "sabkuch", "samajh", "karne",
    "karte", "huya", "huye", "raha", "rahi", "rahe", "diya", "diye", "liye", "hona",
    "chahiye", "sath", "wala", "wali", "wale", "kuch", "bhoot", "bohot", "bahut"
}

def generate_followup(question, answer, feedback):
    lower_ans = answer.lower().strip()
    evasive_keywords = ["don't know", "dont know", "idk", "pata nahi", "no idea", "not sure", "skip", "pass", "whatever", "tell me"]
    
    if any(k in lower_ans for k in evasive_keywords) or len(answer.strip()) < 5:
        return "Since you mentioned you are unfamiliar with that specific detail, let's step back: What high-level goal or problem does that core technical component solve in an AI system?"

    prompt = f"""
You are a Senior AI Technical Interviewer evaluating a candidate's answer in a technical interview.

Previous Question Asked:
{question}

Candidate's Answer (may be in English or Hinglish):
{answer}

Evaluation Notes:
{feedback}

Instructions:
1. Read the candidate's answer carefully.
2. Identify a specific technical term, concept, tool, architecture, or mechanism they mentioned (e.g. Redis, JWT, FastAPI, RAG, HNSW, async/await, Docker, Vector DB, stateless API, etc.).
3. Generate EXACTLY ONE probing follow-up question.
4. Your follow-up MUST explicitly quote or reference the candidate's exact concept/words (e.g., "You mentioned using Redis for session caching...").
5. Ask them to explain the deeper technical trade-off, edge-case handling, or production failure mode of THAT specific concept.
6. Keep response short (maximum 2 sentences).
7. Return ONLY the follow-up question string without quotes or conversational intros.
"""

    llm_response = ask_llm(prompt)
    if llm_response:
        cleaned = llm_response.strip().strip('"').strip("'")
        if len(cleaned) > 10 and "?" in cleaned:
            return cleaned

    # Specialized Technical Concept Mapping
    if "redis" in lower_ans or "memcached" in lower_ans:
        return "You mentioned using an external cache like Redis. How do you handle cache invalidation and eviction policies (e.g., LRU vs TTL) under high throughput?"
    elif "jwt" in lower_ans or "bearer" in lower_ans or "token" in lower_ans:
        return "You highlighted using JWT tokens for auth. How do you handle token revocation or force logout before the token expiration time without maintaining global state?"
    elif "postgres" in lower_ans or "postgresql" in lower_ans or "mongodb" in lower_ans or "database" in lower_ans or "sql" in lower_ans:
        return "You mentioned your database selection. How do you optimize query indexing, connection pooling, and handle slow query bottlenecks under heavy load?"
    elif "async" in lower_ans or "await" in lower_ans or "asynchronous" in lower_ans:
        return "You noted using asynchronous request handling. How do you prevent event loop starvation when CPU-bound operations or blocking I/O tasks are executed?"
    elif "microservice" in lower_ans or "microservices" in lower_ans:
        return "You brought up a microservices architecture. How do you handle distributed transactions or service failure cascading (e.g. using circuit breakers or sagas)?"
    elif "kafka" in lower_ans or "rabbitmq" in lower_ans or "queue" in lower_ans:
        return "You mentioned using a message queue system. How do you guarantee message ordering and handle dead-letter queues when processing fails repeatedly?"
    elif "websocket" in lower_ans or "sse" in lower_ans or "streaming" in lower_ans:
        return "You mentioned real-time streaming connections. How do you manage socket connection drops and re-authentication over unstable networks?"
    elif "stateless" in lower_ans or "sessionid" in lower_ans or "session id" in lower_ans or "session store" in lower_ans:
        return "You mentioned keeping the API stateless and using a sessionId. How would you handle session state persistence across multiple distributed backend nodes if an instance crashes?"
    elif "in-memory" in lower_ans or "memory store" in lower_ans:
        return "You highlighted using an in-memory session store for speed. What external caching database would you transition to for production state persistence across restarts?"
    elif "restart" in lower_ans or "restarts" in lower_ans or "crash" in lower_ans:
        return "You noted that state is lost if the server restarts. What database serialization or session hydrator strategy would you implement to recover active session state seamlessly?"
    elif "concurrent" in lower_ans or "concurrency" in lower_ans or "global state" in lower_ans:
        return "You mentioned avoiding shared global state for concurrency. How do you prevent race conditions or memory leaks when thousands of active sockets connect simultaneously?"
    elif "fastapi" in lower_ans or "api layer" in lower_ans or "backend" in lower_ans:
        return "You mentioned your FastAPI backend architecture. How do you handle asynchronous request handling (`async/await`) versus blocking I/O calls when connecting to external LLM providers?"
    elif "hnsw" in lower_ans or "efsearch" in lower_ans:
        return "You mentioned using HNSW and tuning efSearch for recall-latency trade-offs. How does increasing efSearch specifically impact search recall versus query latency during high-throughput queries?"
    elif "re-ranking" in lower_ans or "reranking" in lower_ans or "re-rank" in lower_ans:
        return "You mentioned passing candidates to a re-ranking stage. What model or cross-encoder architecture do you use for re-ranking, and how do you determine the optimal top-k cut-off?"
    elif "ann" in lower_ans or "approximate nearest" in lower_ans:
        return "You highlighted ANN search for vector matching. What indexing strategy do you use when vector index size exceeds RAM memory limits?"
    elif "metadata" in lower_ans or "filtering" in lower_ans:
        return "You mentioned metadata filtering before re-ranking. Do you use pre-filtering or post-filtering with your vector DB, and why?"
    elif "cache" in lower_ans or "caching" in lower_ans:
        return "You noted caching frequent queries. How do you handle cache invalidation when underlying document embeddings or knowledge base items get updated?"
    elif "cosine" in lower_ans or "similarity" in lower_ans:
        return "You mentioned cosine similarity for vector distance. How do you normalize embeddings or handle magnitude differences when comparing high-dimensional vectors?"
    elif "rag" in lower_ans or "retrieval" in lower_ans:
        return "You mentioned RAG retrieval. How do you detect and handle cases where retrieved document chunks contain conflicting information?"
    elif "few-shot" in lower_ans or "chain-of-thought" in lower_ans or "prompt" in lower_ans:
        return "You mentioned prompt engineering techniques. How do you prevent context window blowouts when few-shot exemplars grow large?"
    elif "function calling" in lower_ans or "tool" in lower_ans or "mcp" in lower_ans:
        return "You brought up function calling and tool execution. How do you handle tool timeouts or invalid JSON arguments returned by the model?"
    elif "docker" in lower_ans or "container" in lower_ans:
        return "You mentioned Docker containerization. How do you structure multi-stage builds to optimize image size for AI model dependencies?"

    # Smart Dynamic Multi-Word Extraction (extracts 1-3 technical words/concepts from candidate's exact answer)
    words = [re.sub(r'[^\w\s\-\.]', '', w) for w in answer.split()]
    tech_candidates = []
    
    for w in words:
        w_lower = w.lower()
        if len(w) >= 3 and w_lower not in STOP_WORDS:
            # Check if uppercase acronym, capitalized tech term, or non-stopword tech term
            if w.isupper() or any(c.isupper() for c in w[1:]) or len(w) >= 4:
                if w not in tech_candidates:
                    tech_candidates.append(w)

    if tech_candidates:
        extracted = tech_candidates[:3]
        if len(extracted) == 1:
            quoted_terms = f"'{extracted[0]}'"
        elif len(extracted) == 2:
            quoted_terms = f"'{extracted[0]}' and '{extracted[1]}'"
        else:
            quoted_terms = f"'{extracted[0]}', '{extracted[1]}', and '{extracted[2]}'"
            
        return f"In your response, you explicitly highlighted {quoted_terms}. How do you handle production edge cases, latency bottlenecks, and failure modes when deploying {extracted[0]} in a high-throughput system?"

    return "Regarding your technical response: Could you elaborate on the specific architectural trade-offs, concurrency handling, and production failure modes for that approach?"