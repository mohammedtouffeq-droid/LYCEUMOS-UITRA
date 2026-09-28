# AI Reality Check

The Reality Check is a proof-of-understanding gate for lesson/topic completion.

Flow: completion request -> targeted 45-second scenario -> student explanation + confidence -> evidence scoring -> pass or repair -> learning-answer evidence -> Learning Graph refresh -> retest.

It never treats a click on `Mark as completed` as mastery. It also never treats the AI score as a permanent grade: it is learning evidence and a repair signal.

API:
- POST `/api/reality-check/start`
- POST `/api/reality-check/{check_id}/submit`

The service is deterministic when no external AI provider is configured, so tests remain reproducible. A future provider can enrich misconception/question generation without changing the persisted contract.
