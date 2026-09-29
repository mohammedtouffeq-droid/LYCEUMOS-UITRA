# EduCore API guide

The FastAPI OpenAPI document is available at `/docs` while the backend is running.

## Core API groups

- `/api/auth/*` — signup, login, logout
- `/api/curriculum/*` — board catalogue, pack details, topics, assets, notes
- `/api/tutor/*` — personal tutor and history
- `/api/vision/*` — image-based study analysis
- `/api/practice/*` — adaptive practice and revision
- `/api/leaderboard` — gamification leaderboard
- `/api/me/goals` — daily/personal goals
- `/api/v9/*` — courses, assignments and classroom workflows
- `/api/standards/*` — standards exports
- `/api/sandbox/*` — isolated educational code execution
- `/metrics` — Prometheus metrics
- `/health/live`, `/health/ready` — service health

All protected routes use `Authorization: Bearer <token>`.
