# Level 5 — Maths / Physics / Coding Verification

Level 5 adds a deterministic verification boundary behind the AI Tutor: the model may propose a solution, but supported results are checked by executable math/physics/code validators before being presented as verified.

## 18-feature coverage
1. SymPy CAS expression verification
2. Algebraic intermediate-step checker
3. Geometry/coordinate validator
4. LaTeX preflight validation
5. SI/unit dimensional checks via Pint (optional)
6. Physics law/boundary sanity checks
7. Deterministic kinematics/projectile simulation foundation
8. Free-body/vector component verification
9. Isolated Python code execution via existing sandbox; production Docker boundary
10. Python AST safety/static analysis + Ruff detection
11. Server-authored test-case harness for hidden/edge cases
12. Static Big-O estimate with explicit heuristic flag
13. PAL/program-aided verification adapters
14. Self-correction boundary: failed verification is returned to the caller rather than treated as truth
15. Z3 formal-logic adapter, fail-closed without explicit formal encoding
16. Interactive Verification Lab UI
17. Verification audit/history with hashed input records
18. Deterministic result metadata that can be injected into future Tutor responses

## Safety and correctness boundaries
- The host is never used as an unrestricted compiler/executor for C++/JavaScript.
- Production multi-language execution requires a dedicated locked-down Docker/Wasm image.
- Hidden grading cases must be server-authored; the public API does not generate or reveal hidden tests.
- Static complexity is labeled heuristic; it is not presented as measured Big-O proof.
- Natural-language theorem statements are not guessed into formal logic. Z3 is used only with explicit verified encodings.
- “100% exact” is reserved for deterministic computations that actually completed successfully; unsupported/optional engines report `unavailable`.

## API
`/api/ai-tutor/verification/health`
`/api/ai-tutor/verification/math/expression`
`/api/ai-tutor/verification/math/equivalence`
`/api/ai-tutor/verification/math/steps`
`/api/ai-tutor/verification/geometry`
`/api/ai-tutor/verification/latex`
`/api/ai-tutor/verification/units`
`/api/ai-tutor/verification/units/compare`
`/api/ai-tutor/verification/physics`
`/api/ai-tutor/verification/fbd`
`/api/ai-tutor/verification/simulation`
`/api/ai-tutor/verification/code/static`
`/api/ai-tutor/verification/code/run`
`/api/ai-tutor/verification/code/tests`
`/api/ai-tutor/verification/code/complexity`
`/api/ai-tutor/verification/pal`
`/api/ai-tutor/verification/formal`
`/api/ai-tutor/verification/history`
