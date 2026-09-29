# Lyceum AI API — Level G Developer Guide

## 1. How another website uses Lyceum

```text
Your Website / App
       |
       | HTTPS + Bearer API key
       v
Lyceum API /v1
       |
       +--> Authentication + tenant isolation + rate limit
       |
       +--> Intent / modality router
       |
       +--> Level A Conversation
       +--> Level B Expert Brain
       +--> Level C Coding Agent
       +--> Level D Vision / Image
       +--> Level E Truth / Verification
       +--> Level F Personal AI
```

## 2. Create a developer API key

An authenticated Lyceum account calls `POST /v1/keys`:

```json
{
  "name": "My LMS",
  "tenant_id": "school_123",
  "plan": "free"
}
```

The response contains the raw key exactly once. Persist only the returned secret on the client/server secret store; Lyceum persists only a SHA-256+pepper hash.

## 3. Ask Lyceum a question

```bash
curl https://api.lyceum.ai/v1/chat/completions \
  -H "Authorization: Bearer lyceum_sec_YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model":"auto",
    "messages":[{"role":"user","content":"Explain Newtons laws in easy English."}],
    "session_id":"student-42-session-7"
  }'
```

### Example response shape

```json
{
  "id":"chatcmpl_...",
  "object":"chat.completion",
  "created":0,
  "model":"qwen3",
  "choices":[{
    "index":0,
    "message":{"role":"assistant","content":"..."},
    "finish_reason":"stop"
  }],
  "usage":{"prompt_tokens":12,"completion_tokens":80,"total_tokens":92},
  "lyceum":{
    "route":{"route":"general","modality":"text","tool":"none"},
    "api_version":"v1",
    "verified":null
  }
}
```

The token counts are deterministic estimates when the underlying provider does not return native counts; they are not claimed to be exact provider tokenization.

## 4. Supported languages

The API itself is language-agnostic: anything that can make HTTPS requests and parse JSON can integrate. Ready-made SDKs can be published for Python, JavaScript/TypeScript, Java, Go, Rust, C#, PHP, Ruby, Kotlin, Swift and Dart/Flutter without changing the API contract.

## 5. Can it clear doubts?

Yes, subject to the configured Level A-F engines:
- normal doubt → conversation/tutor engine
- hard mathematics → reasoning route + deterministic verifier
- coding → coding route + sandbox/testing
- notebook/photo → vision route
- chapter/textbook/PDF → RAG route
- educational diagram → SVG/Mermaid or image-generation route
- personalized learning question → Level F context can be supplied by an integrating application

A configured model/tool is still required for real model-generated answers. The gateway does not fabricate success when a backend model is unavailable.

## 6. How many people can use it?

There is intentionally no fake fixed number such as “1 million users.” The real limit is determined by the deployed API replica count, Redis throughput, PostgreSQL throughput, network, and the throughput of the selected model-serving infrastructure. Horizontal scaling can add API replicas, but model throughput can remain the bottleneck.

For a real claim, run a load test in the target cloud and report p50/p95/p99 latency, error rate, requests/sec, concurrent users, and model tokens/sec.

## 7. What is and is not production-complete here?

Implemented in Level G:
- `/v1/chat/completions`
- API-key issuance + hashed storage
- tenant-aware rate limiting
- routing contract
- usage metering
- session records
- webhook job records and SSRF-safe basic URL gate
- OpenAPI-compatible JSON response envelope
- capability contract

Still deployment/integration work rather than falsely marked complete:
- global DNS/load-balancer rollout
- real distributed queue worker fleet
- billing provider integration
- public npm/PyPI/Flutter/Swift SDK publishing
- production LTI and Chrome Web Store distribution
- CDN/static widget deployment
- measured multi-region user capacity
