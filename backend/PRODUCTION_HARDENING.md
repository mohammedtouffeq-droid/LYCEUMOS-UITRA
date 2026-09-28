# EduCore Production Hardening

## Database
Use Alembic for every schema change:
`alembic upgrade head`
Never rely on `create_all()` as the production migration mechanism.

## Authentication
Set a random 32+ character JWT secret and explicit allowed origins.
Use short access-token expiry and add refresh-token rotation before public launch.

## Distributed rate limiting/jobs
Install Redis and set `REDIS_URL` for multi-instance deployments. The local in-process limiter/worker are development fallbacks only.

## Exams
Clients submit answers, never authoritative scores. Scores are calculated server-side from stored exam questions.

## Credentials
Only authorized teacher/institution/platform issuers may create verifiable credentials.

## Code execution
Do not execute learner code in the API process. Use an isolated sandbox with CPU, memory, time, process, filesystem and network restrictions.


## Final security hardening applied

- Authentication rate limiting no longer trusts arbitrary client-supplied `X-Forwarded-For`. Forwarded client IPs are used only when the immediate peer belongs to `TRUSTED_PROXY_CIDRS`.
- JWTs now carry a unique `jti` and `iat`. Logout revokes the token until its expiry; production revocation is Redis-backed and fails closed when the required session service is unavailable.
- `/api/auth/logout` is available for explicit session invalidation.
- Production configuration validation requires Redis when token revocation is configured as mandatory.
- Security regression tests cover forwarded-header spoofing, trusted proxies, and token revocation.

These changes improve security; they do not by themselves constitute a completed penetration test, load test, compliance certification, or multi-region deployment.
