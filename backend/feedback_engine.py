import json
from llm_service import ask_llm
from curriculum_service import load_curriculum, get_day, get_module_for_day

def is_turn_valid(h):
    ans = (h.get("answer") or "").strip()
    if len(ans) < 10:
        return False
    eval_obj = h.get("evaluation")
    if isinstance(eval_obj, dict) and eval_obj.get("is_evasive") is True:
        return False
    return True

def build_day_wise_breakdown(history):
    breakdown = []
    for idx, turn in enumerate(history or []):
        day_num = turn.get("day", 1)
        day_obj = get_day(day_num) or {}
        module_obj = get_module_for_day(day_num) or {}
        
        topic_title = day_obj.get("title", f"Day {day_num} Topic")
        day_title = f"Day {day_num}: {topic_title}"
        module_title = module_obj.get("title", "")
        question = turn.get("question", "")
        answer = turn.get("answer", "")
        eval_obj = turn.get("evaluation") or {}
        
        score = eval_obj.get("score", 0) if isinstance(eval_obj, dict) else 0
        feedback_note = eval_obj.get("feedback", "") if isinstance(eval_obj, dict) else ""
        is_evasive = eval_obj.get("is_evasive", False) if isinstance(eval_obj, dict) else False
        key_concept = eval_obj.get("key_concept", "") if isinstance(eval_obj, dict) else ""

        tools = day_obj.get("tools", [])
        objectives = day_obj.get("objectives", [])
        
        tools_str = ", ".join(tools) if tools else "curriculum tooling"
        objectives_str = "; ".join(objectives) if objectives else "core technical principles"
        
        if is_evasive or len(answer.strip()) < 10:
            status = "Needs Improvement / Unanswered"
            evaluation = f"Lacking depth on {day_title}. Candidate provided an evasive or brief answer."
            where_lacking = (
                f"Candidate expressed uncertainty or skipped technical detail on '{topic_title}'. "
                f"Key areas missing: hands-on experience with {tools_str}. "
                f"Needs improvement on objectives: {objectives_str}."
            )
        elif score >= 8:
            status = "Excellent"
            evaluation = f"Demonstrated strong technical mastery of {day_title}. {feedback_note}"
            where_lacking = (
                f"Strong overall response on '{topic_title}'. To reach senior proficiency, focus on "
                f"production edge-cases, system latency optimization, and automated failovers."
            )
        elif score >= 5:
            status = "Solid"
            evaluation = f"Solid baseline understanding of {day_title}. {feedback_note}"
            where_lacking = (
                f"Candidate covered basic concepts of '{topic_title}' but missed key implementation "
                f"trade-offs and metric-backed evidence. Review tools: {tools_str}."
            )
        else:
            status = "Needs Improvement"
            evaluation = f"Lacks technical depth on {day_title}. {feedback_note}"
            where_lacking = (
                f"Candidate response was incomplete for '{topic_title}'. Lacking depth in: {objectives_str}. "
                f"Recommend re-studying cohort materials for Day {day_num}."
            )

        is_strong = (score >= 8)
        strong_topic = topic_title if is_strong else None
        improvement_topic = topic_title if not is_strong else None
        
        if is_strong:
            summary_note = f"Day {day_num} ({topic_title}): Demonstrated strong technical mastery."
        else:
            summary_note = f"Day {day_num} ({topic_title}): Needs improvement on core technical depth and implementation trade-offs."

        breakdown.append({
            "dayNumber": day_num,
            "dayTitle": day_title,
            "topic": topic_title,
            "moduleTitle": module_title,
            "question": question,
            "answer": answer if answer else "(No response provided)",
            "score": score,
            "status": status,
            "keyConcept": key_concept,
            "evaluation": evaluation,
            "whereLacking": where_lacking,
            "isStrong": is_strong,
            "improvementTopic": improvement_topic,
            "strongTopic": strong_topic,
            "summaryNote": summary_note,
            "tools": tools,
            "objectives": objectives
        })
    return breakdown

def generate_feedback(history):
    history = history or []
    day_wise_breakdown = build_day_wise_breakdown(history)
    # Filter for valid, non-evasive answers with at least 10 chars of technical response
    valid_turns = [h for h in history if is_turn_valid(h)]
    
    # 0% Scorecard Safeguard: If candidate provided 0 valid answers or ended interview immediately
    if not valid_turns:
        return {
            "summary": "The candidate terminated the interview session without providing technical responses to the questions asked. Overall readiness score: 0%.",
            "strengths": ["No technical strengths could be evaluated due to missing candidate responses."],
            "gaps": ["Candidate provided no valid technical answers during the interview session."],
            "next": [
                "Re-take the technical interview session and attempt all questions.",
                "Review the 31-day AI Cohort curriculum modules from Day 1 to Day 31.",
                "Practice explaining technical implementation trade-offs in structured format."
            ],
            "dayWiseBreakdown": day_wise_breakdown
        }

    # Calculate actual earned score vs max required interview score (min 8 turns * 10 pts)
    total_earned = sum(h["evaluation"]["score"] for h in valid_turns if h.get("evaluation") and isinstance(h["evaluation"], dict) and "score" in h["evaluation"])
    min_required_turns = 8
    max_possible_points = max(min_required_turns, len(history)) * 10
    percent_score = min(98, max(0, int((total_earned / max_possible_points) * 100)))

    prompt = f"""
You are a Senior AI Engineering Interview Evaluator.

Review the complete interview history below:
{json.dumps(history, indent=2)}

Generate structured final feedback based on the candidate's actual valid responses.
Overall Readiness Score calculated from actual responses: {percent_score}%.

Return ONLY valid JSON matching this EXACT schema:
{{
    "summary": "High-level summary of candidate performance concluding strictly with 'Overall readiness score: {percent_score}%.'",
    "strengths": [
        "Concise strength 1",
        "Concise strength 2"
    ],
    "gaps": [
        "Knowledge gap 1",
        "Knowledge gap 2"
    ],
    "next": [
        "Actionable next step 1",
        "Actionable next step 2"
    ]
}}

Rules:
- summary: 2-3 sentence overview concluding with 'Overall readiness score: {percent_score}%.'
- strengths: list of 2-4 string bullet points.
- gaps: list of 2-4 string bullet points highlighting areas needing deeper knowledge.
- next: list of 2-4 string recommended learning actions or project steps.
- Return ONLY JSON.
"""

    llm_response = ask_llm(prompt)
    if llm_response:
        try:
            cleaned = llm_response.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.replace("```json", "").replace("```", "").strip()
            data = json.loads(cleaned)
            if "summary" in data and "strengths" in data and ("gaps" in data or "weaknesses" in data):
                summary_text = data.get("summary", "")
                if f"{percent_score}%" not in summary_text:
                    summary_text += f" Overall readiness score: {percent_score}%."
                return {
                    "summary": summary_text,
                    "strengths": data.get("strengths", []),
                    "gaps": data.get("gaps") or data.get("weaknesses") or [],
                    "next": data.get("next") or data.get("recommendations") or [],
                    "dayWiseBreakdown": day_wise_breakdown
                }
        except Exception as e:
            print("[FeedbackEngine] JSON parse error:", e)

    # Intelligent Fallback Feedback based on valid turns analysis
    questions_summary = [h.get("question", "") for h in valid_turns if h.get("question")]
    topics_discussed = []
    if any("embedding" in q.lower() or "vector" in q.lower() for q in questions_summary):
        topics_discussed.append("Vector Embeddings & Search")
    if any("rag" in q.lower() or "retrieval" in q.lower() for q in questions_summary):
        topics_discussed.append("RAG Systems Architecture")
    if any("prompt" in q.lower() or "function" in q.lower() for q in questions_summary):
        topics_discussed.append("Prompt Engineering & Structured Outputs")
    if any("agent" in q.lower() or "mcp" in q.lower() for q in questions_summary):
        topics_discussed.append("Agentic AI & Model Context Protocol")
    if any("docker" in q.lower() or "deploy" in q.lower() or "api" in q.lower() for q in questions_summary):
        topics_discussed.append("Production AI Deployment & Tooling")

    topics_str = ", ".join(topics_discussed) if topics_discussed else "AI Engineering & Systems Design"

    if percent_score >= 70:
        summary = f"The candidate demonstrated strong foundational knowledge across {topics_str}. Responses showed solid technical reasoning and practical understanding of AI architecture design. Overall readiness score: {percent_score}%."
        strengths = [
            f"Strong conceptual grasp of core concepts across {topics_str}",
            "Clear technical communication and structured problem solving",
            "Effective explanation of key trade-offs in enterprise AI systems"
        ]
        gaps = [
            "Could provide deeper quantitative benchmarks and latency optimization metrics",
            "Opportunity to elaborate more on production edge cases and error handling"
        ]
        next_steps = [
            "Implement production observability and tracing for RAG and multi-agent workflows",
            "Experiment with advanced index tuning (e.g. HNSW parameter optimization) in vector DBs",
            "Prepare deep-dive code walkthroughs of capstone projects for senior architecture reviews"
        ]
    else:
        summary = f"The candidate completed partial evaluation across {topics_str}, but needs deeper practice explaining underlying technical mechanics and enterprise deployment trade-offs. Overall readiness score: {percent_score}%."
        strengths = [
            "Good understanding of high-level AI concepts and tools used in the cohort",
            "Enthusiastic approach to explaining built systems"
        ]
        gaps = [
            "Incomplete technical depth on low-level mechanics (e.g. similarity metrics, token window budgets)",
            "Brief responses that omit practical edge case handling and architectural alternatives"
        ]
        next_steps = [
            "Review cohort curriculum days on vector database indexing and multi-agent coordination",
            "Practice mock interview responses focusing on trade-off analysis and metric-driven answers",
            "Build hands-on sample implementations of custom MCP servers and guardrail pipelines"
        ]

    return {
        "summary": summary,
        "strengths": strengths,
        "gaps": gaps,
        "next": next_steps,
        "dayWiseBreakdown": day_wise_breakdown
    }