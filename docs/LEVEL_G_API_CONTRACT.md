# LEVEL G — Lyceum AI API

## Public contract
`POST /v1/chat/completions` accepts an OpenAI-compatible chat envelope and an HTTP Bearer API key. The gateway performs tenant lookup, tiered rate limiting, deterministic modality routing, usage metering, and unified JSON responses before invoking Level A-F engines.

## Example request
```http
Authorization: Bearer lyceum_sec_...
Content-Type: application/json
```
```json
{
  "model": "auto",
  "messages": [{"role": "user", "content": "Explain Newton's laws simply."}],
  "session_id": "student-session-123"
}
```

## What clients can use
Any language that can make HTTPS requests and parse JSON can use the API: Python, JavaScript/TypeScript, Java, C#, Go, Rust, PHP, Ruby, Kotlin, Swift, Dart/Flutter, C++, and others. Native SDKs can be added later without changing the HTTP contract.

## Important capacity statement
There is intentionally **no fake hard-coded maximum user count**. The number of simultaneous users is a deployment-capacity property controlled by API replicas, Redis, PostgreSQL, network, and—most importantly—model-serving throughput. The API contract is multi-tenant and horizontal-scaling-ready, but a real users-at-once benchmark must be measured in the target cloud.

## Security
Raw API keys are returned once at creation and only a salted/peppered SHA-256 hash is persisted. Per-tenant namespaces are represented explicitly in the gateway contract. Production should terminate TLS at the edge/load balancer and require Redis for multi-instance rate limiting.

## Current Level G boundaries
- `/v1/chat/completions` is implemented.
- Image generation is not silently triggered by normal chat; visual requests are routed to the existing Level D engine boundary.
- Heavy jobs expose a webhook contract and persistence record; a production distributed worker (Celery/RabbitMQ/etc.) still needs deployment/operations before claiming asynchronous execution capacity.
- Global load balancing/CDN, paid billing, public SDK package publishing, and LTI/Chrome distribution are integration/deployment layers, not faked as complete by this code.
