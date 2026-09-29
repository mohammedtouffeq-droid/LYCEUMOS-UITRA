# Lyceum production-readiness contract

The codebase is hardened so production infrastructure can be deployed without
changing application semantics. Account-owned services are intentionally not
faked inside the repository.

## Included
- backend regression/security tests
- canonical SQLAlchemy metadata + Alembic migrations
- Kubernetes API deployment, HPA, PDB and ingress examples
- PostgreSQL backup script with SHA-256 sidecar and retention
- Prometheus alert rules
- GitHub CI for backend tests and web build
- production Docker configuration and health endpoints

## Required external provisioning
- real PostgreSQL HA/PITR service
- Redis/queue service
- CDN/WAF/object storage
- DNS/TLS certificates
- cloud secret manager
- Google/Apple/OTP provider credentials
- AI provider credentials
- payment provider merchant accounts and webhook secrets

Those are deliberately not embedded in the ZIP. A ZIP cannot create or own
bank, cloud, identity-provider, or payment accounts.

## Release gate
Run `scripts/verify_release.sh`, then run `npm ci && npm run build` in
`apps/web`. Before public launch, perform staging load, security, backup/restore,
failover and incident-response drills.
