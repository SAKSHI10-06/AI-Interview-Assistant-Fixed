import requests, json, time
BASE='http://127.0.0.1:8001/api/interview'
sid='test-session-1'
# Start
resp=requests.post(BASE, json={'sessionId': sid, 'candidateId':'CAND-003', 'message':''})
print('START', resp.status_code)
print(resp.json())
answers=['I implemented embedding pipelines using sentence-transformers and stored vectors in Chroma. We used cosine similarity and tuned HNSW parameters for recall.',
'We optimized indexing and used efSearch adjustments to trade latency for recall; employed caching for frequent queries.',
'On prompt engineering, we use few-shot exemplars and dynamic system prompts to control tone; we also truncate contexts when near token limits.',
'For backend integration, we used FastAPI with uvicorn and connection pooling to Postgres; async endpoints handled LLM calls via background tasks.',
'We containerized via Docker multi-stage builds and used readiness probes in Kubernetes to handle rolling updates.',
'For agents, LangChain agents orchestrated tool calls with retries and timeouts; MCP registered tool schemas for secure calls.',
'We implemented monitoring with Prometheus and tracing with OpenTelemetry, alerting on latency regressions.',
'To handle session state, we used Redis for persistence and fallback to durable storage for recovery.']
for a in answers:
    r=requests.post(BASE, json={'sessionId': sid, 'message': a})
    j=r.json()
    print('TURN', r.status_code, 'done=', j.get('done'))
    print('meta', json.dumps(j.get('meta'), indent=2))
    print('reply', j.get('reply')[:250])
    if j.get('done'):
        print('FEEDBACK_KEYS', list(j.get('feedback',{}).keys()))
        break
    time.sleep(0.2)
