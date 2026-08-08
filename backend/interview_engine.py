from candidate_service import get_candidate, get_detailed_candidate_profile, get_candidate_completion_metrics
from curriculum_service import get_day, get_module_for_day
from llm_service import ask_llm

def generate_question(candidate_id_or_dict, day_number, history=None):
    """
    Generates a candidate-tailored, curriculum-aligned technical interview question.
    Accepts optional session history to prevent duplicate questions and adapt difficulty based on live performance trends.
    """
    candidate = get_candidate(candidate_id_or_dict)
    day = get_day(day_number)
    
    if not day:
        return "Could you summarize your key technical takeaways and capstone architecture from the 31-day AI Cohort?"
    
    topic = day.get("title", "AI Topic")
    objectives = day.get("objectives", [])
    module = get_module_for_day(day_number)
    module_title = module.get("title") if module else "AI Engineering"
    
    candidate_profile = get_detailed_candidate_profile(candidate)
    metrics = get_candidate_completion_metrics(candidate)
    
    member = candidate.get("member", {}) if isinstance(candidate, dict) else {}
    job_role = member.get("jobRole", "Software Engineer")
    exp_years = member.get("yearsExperience", 0)
    
    # Analyze live session history for performance trends & duplicate avoidance
    history = history or []
    previous_questions = [h.get("question", "") for h in history if h.get("question")]
    previous_scores = [
        h["evaluation"]["score"]
        for h in history
        if h.get("evaluation") and isinstance(h["evaluation"], dict) and "score" in h["evaluation"]
    ]
    
    avg_perf = sum(previous_scores) / len(previous_scores) if previous_scores else None
    
    perf_note = ""
    if avg_perf is not None:
        if avg_perf >= 7.5:
            perf_note = f"Live Performance Trend: Candidate is performing strongly (avg score {avg_perf:.1f}/10). Elevate technical depth to high-throughput scaling, edge-case failure modes, and system architecture."
        elif avg_perf < 5.5:
            perf_note = f"Live Performance Trend: Candidate struggled in earlier turns (avg score {avg_perf:.1f}/10). Focus on foundational mechanics, baseline application, and clear core concepts."
        else:
            perf_note = f"Live Performance Trend: Candidate is showing solid understanding (avg score {avg_perf:.1f}/10). Test practical design trade-offs."
    
    # Check if candidate struggled or mastered this specific mission day
    missions = candidate.get("missions", []) if isinstance(candidate, dict) else []
    day_mission = next((m for m in missions if m.get("day") == day_number), None)
    
    attempts = day_mission.get("attempts", 1) if day_mission else 1
    skipped = day_mission.get("skipped", False) if day_mission else False
    
    mission_status_note = ""
    if skipped:
        mission_status_note = f"Note: Candidate skipped Day {day_number} during the cohort. Ask a foundational question to test if they acquired this skill independently."
    elif attempts > 2:
        mission_status_note = f"Note: Candidate required {attempts} attempts for Day {day_number}. Probe core concepts and potential sticking points."
    else:
        mission_status_note = f"Note: Candidate passed Day {day_number} on 1st attempt. Test deeper technical execution."

    prev_questions_text = "\n".join([f"- {q}" for q in previous_questions[-4:]]) if previous_questions else "None (first turn)"
    
    prompt = f"""
You are a Senior Technical AI Interviewer conducting a personalized interview for a candidate from the 31-Day AI Cohort.

Detailed Candidate Profile:
{candidate_profile}

Target Curriculum Day {day_number}: {topic} (Module: {module_title})
Mission Status for Day {day_number}: {mission_status_note}
{perf_note}

Learning Objectives for Day {day_number}:
{chr(10).join(['- ' + obj for obj in objectives])}

Previously Asked Questions in Session (MUST NOT REPEAT):
{prev_questions_text}

Instructions for Question Precision & Adaptation:
1. Craft EXACTLY ONE precise, realistic technical interview question targeting Day {day_number} ({topic}).
2. NEVER repeat or overlap with any previously asked questions listed above.
3. Calibrate difficulty strictly based on candidate role ({job_role}), experience ({exp_years} yrs), cohort tier ({metrics['tier']}), and live performance trend.
4. Keep question focused, professional, and concise (1-2 sentences maximum).
5. Return ONLY the question text without introductory greetings or surrounding quotes.
"""

    llm_response = ask_llm(prompt)
    if llm_response:
        cleaned = llm_response.strip().strip('"').strip("'")
        # Ensure LLM did not return a duplicate question
        if len(cleaned) > 15 and cleaned not in previous_questions:
            return cleaned

    # Candidate-aware Fallback Question Generator (guarantees zero duplicates & role adaptation)
    fallback_questions = {
        1: f"How did you configure your Python virtual environment in VS Code, and how do you enforce dependency isolation for {job_role} projects?",
        2: "When running Ollama locally, how do you verify local model inference speed and balance parameter size with hardware constraints?",
        3: f"What architectural considerations were needed when connecting your Vite React frontend to the FastAPI backend service for your {job_role} workflow?",
        4: "How do you systematically clean and chunk unstructured text before feeding it into downstream tokenizers or embedding models?",
        5: "What strategies do you use for data transformation when handling multi-format document payloads for AI pipelines?",
        6: "How do you evaluate dataset quality and prevent data leakage when assembling training/eval datasets?",
        7: "Can you explain how dense embedding models capture semantic distance in high-dimensional vector spaces compared to keyword matching?",
        8: "How does an HNSW vector index balance query latency and recall accuracy compared to flat indexing in Vector DBs?",
        9: "How do hybrid search techniques combine sparse BM25 signals with dense vector retrieval?",
        10: "What latency overheads occur in end-to-end vector matching engines, and how do you optimize top-k retrieval performance?",
        11: "In an end-to-end RAG architecture, how do you handle prompt context window limits when retrieved chunks exceed token budgets?",
        12: "What prompt engineering techniques (such as few-shot exemplars or chain-of-thought) produce the most deterministic JSON outputs?",
        13: "How do function calling and tool schemas allow an LLM to interact with external APIs safely?",
        14: "What are the trade-offs between Parameter-Efficient Fine-Tuning (PEFT/LoRA) and full model fine-tuning?",
        15: "How do system prompts and guardrails enforce role boundaries and prevent prompt injection attacks?",
        16: f"What architecture did you use for your FastAPI chatbot backend to handle concurrent chat sessions cleanly as a {job_role}?",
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
        31: f"In your Capstone project, what major architectural decisions did you make as a {job_role}, and how did you measure system throughput?"
    }

    base_q = fallback_questions.get(day_number)
    if base_q and base_q not in previous_questions:
        return base_q
    
    if objectives:
        alt_q = f"Regarding Day {day_number} on {topic}: How would you apply {objectives[0].lower()} in your role as a {job_role}?"
        if alt_q not in previous_questions:
            return alt_q
    
    return f"Can you detail your technical design approach and trade-offs for {topic} on Day {day_number}?"