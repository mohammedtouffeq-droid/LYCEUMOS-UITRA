# Level 5 — Execution & Deep Verification Engine

Level 5 adds a deterministic validation layer behind the AI Tutor. The LLM is treated as a proposer, never the mathematical/code source of truth.

## Implemented
- SymPy expression simplification and symbolic equivalence.
- Algebraic step checker that stops at the first invalid transformation.
- Geometry distance and polygon-area validation (Shapely optional; deterministic shoelace fallback).
- LaTeX delimiter/syntax preflight.
- Pint unit conversion/dimensionality checks (optional dependency).
- Deterministic Newton-2, mass/energy conservation sanity checks and vector/FBD sums.
- Deterministic kinematics/projectile calculators as a physics simulation foundation.
- Existing isolated Python teaching sandbox wired into verification; Docker remains the production boundary.
- Python AST safety analysis and optional Ruff availability reporting.
- Test-case harness API with an explicit rule that hidden tests remain server-authored.
- Static Big-O heuristic with an explicit heuristic flag; runtime benchmarking is not faked.
- PAL adapter: deterministic engines can be called before accepting an AI result.
- Z3 adapter is fail-closed unless an explicit verified formal encoding is supplied; no arbitrary natural-language theorem is guessed.
- Verification audit records per student with hashed inputs and result JSON.
- Interactive `/verification` playground for Math/Steps/Physics/Python.

## Security boundary
C++/JavaScript execution is not silently run on the host. Production requires a dedicated locked-down Docker/Wasm runner. The development release reports `unavailable` until that image is explicitly configured.

## What is deliberately not claimed
- No claim of 100% correctness for arbitrary natural-language physics or theorem proving.
- No claim that a static complexity estimate equals a benchmark measurement.
- No claim that optional heavyweight packages are installed in every environment.
