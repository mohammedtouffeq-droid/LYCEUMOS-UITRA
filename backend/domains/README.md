# EduCore Domain Architecture

Business domains are separated from HTTP routing and infrastructure. Existing V1–V19 routes remain backward-compatible; new work belongs under these domains and the canonical `/api/v1/...` surface.

Domains: auth, learning, assessment, institutions, credentials, career, ai, integrations.
