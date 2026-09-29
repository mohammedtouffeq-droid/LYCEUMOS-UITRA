# Production deployment

## Web
Build the Next.js app with `npm run build` and deploy the standalone output behind a CDN/reverse proxy.

## API
Run FastAPI behind a TLS-terminating proxy with PostgreSQL and Redis. Keep API secrets in the provider's secret manager.

## Media
Use private object storage and signed URLs for student uploads, especially vision images and class recordings.

## Monitoring
Prometheus scrapes `/metrics`. Add alerting for 5xx rate, latency, queue depth, database health and AI provider failures.

## Scale
Load test in staging before increasing replicas. Use regional API pools only after database/session architecture has been tested for the chosen consistency model.
