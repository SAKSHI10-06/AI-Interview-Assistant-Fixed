import re
from llm_service import ask_llm

def generate_followup(question, answer, feedback):
    prompt = f"""
You are a Senior AI Technical Interviewer.

Previous Question:
{question}

Candidate Response:
{answer}

Evaluation Feedback:
{feedback}

Instructions:
Look closely at the candidate's response. Pick out specific technical terms or mechanisms they mentioned (e.g. HNSW, efSearch, re-ranking, metadata filtering, top-k, chunking, SSE, Docker, etc.) and generate EXACTLY ONE probing follow-up question asking them to explain the deeper trade-off or implementation detail of THAT specific concept.

Rules:
- Directly reference what the candidate said in their answer.
- Ask only one question.
- Do NOT answer the question.
- Maximum 2 sentences.
- Return ONLY the question string.
"""

    llm_response = ask_llm(prompt)
    if llm_response:
        cleaned = llm_response.strip().strip('"').strip("'")
        return cleaned

    # Smart Keyword-Aware Follow-up Generator (inspects candidate's exact words!)
    lower_ans = answer.lower()

    if "hnsw" in lower_ans or "efsearch" in lower_ans:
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
    
    # Generic concept follow-up referencing candidate's point
    return f"You mentioned key architectural points in your response. Could you elaborate on the specific trade-offs or edge-case handling you implemented for that approach?"