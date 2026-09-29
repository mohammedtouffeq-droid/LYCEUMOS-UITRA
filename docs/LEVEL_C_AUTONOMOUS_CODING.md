# Level C — Proper Coding AI

## Workflow
Understand → Plan → Write → Run → Test → Diagnose → Fix → Retest → Explain.

## Production capabilities
- Project blueprint, stack selection, AST codebase mapping, system design inventory.
- Persistent workspaces with path-traversal protection and file-size/file-count limits.
- Deterministic Python AST gate plus bounded command execution.
- Pytest/Node test runners, traceback parsing, regression retests, bounded self-healing.
- Diff-based mechanical patching and final verification/explanation logs.
- Level B Docker sandbox remains the execution boundary for multi-language workloads.
- Cloud deploy, git push, public live preview, and unbounded auto-fix are intentionally explicit/non-implicit operations.

## HTTP API
- `POST /api/ai-coding/build`
- `POST /api/ai-coding/map`
- `GET /api/ai-coding/capabilities`
- `GET /api/ai-coding/health`
