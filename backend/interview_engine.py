from candidate_service import get_candidate, get_candidate_summary
from curriculum_service import get_day, get_module_for_day
from llm_service import ask_llm

def generate_question(candidate_id_or_dict, day_number):
    candidate = get_candidate(candidate_id_or_dict)
    day = get_day(day_number)
    
    if not day:
        return "Could you summarize your key takeaways from the AI Cohort so far?"
    
    topic = day.get("title", "AI Topic")
    objectives = day.get("objectives", [])
    module = get_module_for_day(day_number)
    module_title = module.get("title") if module else "AI Engineering"
    
    candidate_info = get_candidate_summary(candidate)
    
    prompt = f"""
You are a Senior Technical AI Interviewer conducting a personalized interview for a candidate who completed Day {day_number} of the AI Cohort.

Candidate Background:
{candidate_info}

Curriculum Day {day_number}: {topic} (Module: {module_title})
Learning Objectives:
{chr(10).join(['- ' + obj for obj in objectives])}

Instructions:
1. Ask EXACTLY ONE clear, realistic technical interview question testing key concepts from Day {day_number}.
2. Tailor tone to the candidate's experience and specific mission details.
3. Keep the question focused and concise (1-2 sentences maximum).
4. Return ONLY the question text without conversational intro or quotes.
"""

    llm_response = ask_llm(prompt)
    if llm_response:
        cleaned = llm_response.strip().strip('"').strip("'")
        return cleaned

    # Domain-specific Intelligent Fallback Questions tailored by Day & Objectives
    fallback_questions = {
        1: "How did you configure your Python virtual environment in VS Code, and why is isolation important for AI projects?",
        2: "When running Ollama locally, how do you verify local model inference speed and balance parameter size with hardware resource constraints?",
        3: "What architectural considerations were needed when connecting your Vite React frontend to the FastAPI backend service?",
        4: "How do you systematically clean and chunk unstructured text before feeding it into downstream tokenizers or embedding models?",
        5: "What strategies do you use for data transformation when handling multi-format document payloads for AI pipelines?",
        6: "How do you evaluate dataset quality and prevent data leakage when assembling training/eval datasets?",
        7: "Can you explain how dense embedding models capture semantic distance in high-dimensional vector spaces compared to keyword matching?",
        8: "How does an HNSW vector index balance query latency and recall accuracy compared to flat indexing in Vector DBs?",
        9: "How do hybrid search techniques combine sparse BM25 signals with dense vector retrieval?",
        10: "What latency overheads occur in end-to-end vector matching engines, and how do you optimize top-k retrieval performance?",
        11: "In an end-to-end RAG architecture, how do you handle prompt context window limits when retrieved chunks exceed token budgets?",
        12: "What prompt engineering techniques (such as few-shot exemplars or chain-of-thought) produce the most deterministic JSON schema outputs?",
        13: "How do function calling and tool schemas allow an LLM to interact with external APIs safely?",
        14: "What are the trade-offs between Parameter-Efficient Fine-Tuning (PEFT/LoRA) and full model fine-tuning?",
        15: "How do system prompts and guardrails enforce role boundaries and prevent prompt injection attacks?",
        16: "What architecture did you use for your FastAPI chatbot backend to handle concurrent chat sessions cleanly?",
        17: "How do you maintain stateful conversation history without exceeding context windows over prolonged multi-turn sessions?",
        18: "What are the advantages of Server-Sent Events (SSE) versus WebSockets for streaming LLM response tokens to a web UI?",
        19: "How do you design fallback mechanisms in a chatbot backend when primary LLM endpoints encounter rate limits?",
        20: "How do you summarize or truncate long conversation histories while preserving core user intent and entity memory?",
        21: "How do LangChain or LlamaIndex agents decide tool execution paths based on step-by-step reasoning loops?",
        22: "In a multi-agent orchestration architecture, how do worker agents pass context back to the manager agent?",
        23: "What core problem does the Model Context Protocol (MCP) solve for standardized LLM-to-tool integration?",
        24: "How do custom MCP servers register tool schemas and handle asynchronous tool call execution?",
        25: "What metrics (e.g. Faithfulness, Answer Relevance, Context Precision) do you monitor when evaluating RAG pipelines?",
        26: "How do red-teaming techniques and guardrail models protect production AI apps against adversarial inputs?",
        27: "What strategies do you use for caching frequent vector search queries and LLM prompts to reduce API costs?",
        28: "How do you structure a Dockerfile for a Python AI service to optimize layer caching and keep container images lean?",
        29: "What telemetry, tracing, and log metrics do you track to detect model latency degradation in production?",
        30: "How do CI/CD automation pipelines test and deploy AI application releases safely?",
        31: "In your Capstone project, what major architectural decisions did you make, and how did you measure system throughput?"
    }

    if day_number in fallback_questions:
        return fallback_questions[day_number]
    
    if objectives:
        return f"Regarding Day {day_number} on {topic}: How would you explain the core concepts behind {objectives[0].lower()}?"
    
    return f"Can you detail your technical design approach for {topic} on Day {day_number}?"