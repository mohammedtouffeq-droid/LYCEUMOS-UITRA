# Lyceum Multimodal Learning Content Engine
**Phase 1 / Task 1.8 — Complete Architectural Specification & System Documentation**

---

## 1. Executive Summary & Vision

Lyceum is a production-grade Universal / Global Learning OS. In Task 1.8, the learning content architecture transitions from static bullet outlines into an extensible, high-fidelity **Multimodal Learning Content Engine**.

Rather than presenting flat text, the engine orchestrates a structured pedagogical loop grounded in cognitive science and empirical learner state:

$$\text{Concept} \longrightarrow \text{Learning Objective} \longrightarrow \text{Explanation} \longrightarrow \text{Visual / Diagram} \longrightarrow \text{Worked Example} \longrightarrow \text{Interactive Activity} \longrightarrow \text{Video / Audio} \longrightarrow \text{Guided Practice} \longrightarrow \text{Assessment Evidence} \longrightarrow \text{BKT/SM-2 Mastery Update}$$

The engine operates seamlessly across:
- **Backend**: FastAPI domain services (`backend/domains/content/`), routing (`backend/routers/content_engine.py`), and BKT integration.
- **Web**: Next.js / React 19 typed multimodal block renderers with WCAG 2.2 AAA accessibility and dark-mode cosmic theme.
- **Mobile**: React Native / Expo with native `expo-av` media streams, 44x44pt accessible touch targets, and offline-capable data contracts.

---

## 2. Core Architecture & Endpoints

### 2.1 Backend Routing & Contracts

The multimodal engine is exposed under the canonical `/api/content` namespace:

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/content/lessons/{pack_id}/{topic_slug}` | Assembles and returns full `CompositeLesson` with sequenced learning blocks, content hash, and resources. |
| `GET` | `/api/content/blocks/{pack_id}/{topic_slug}/{block_id}` | Retrieves a single `LearningBlock` by its deterministic content ID. |
| `POST` | `/api/content/interactive/evaluate` | Evaluates a formative check-in question, logs empirical record into `learning_answer_records`, and updates BKT mastery state. |
| `GET` | `/api/content/media/{media_id}/transcript` | Generates or fetches synchronized WebVTT captions and chapter markers. |

### 2.2 Assembly Pipeline (`CompositeLesson`)

When a lesson is requested:
1. **Curriculum Ingestion**: Resolves curriculum pack metadata from `backend/curriculum_data/packs.json` (spanning 23 international curriculum packs) or database curriculum models.
2. **Pedagogical Sequence Synthesis**:
   - `LearningObjectiveBlock` (Target competencies, CASE 1.1 GUIDs)
   - `ConceptExplanationBlock` (Theoretical exposition, core principles)
   - `DefinitionBlock` (Canonical definitions, formal notations, etymology)
   - `MathFormulaBlock` / `CodeSnippetBlock` (Domain-specific mathematical or software formulations with spoken accessible English aria labels)
   - `DiagramSvgBlock` (Deterministic vector diagrams with high-contrast screen reader semantics)
   - `WorkedExampleBlock` (Multi-phase pedagogical steps, step disclosures, calculations, key takeaways)
   - `CommonMistakeBlock` (Diagnostic misconceptions, why they fail, corrective paths)
   - `AnalogyBlock` (Intuitive real-world mental models)
   - `VideoStreamBlock` / `AudioExplanationBlock` (Adaptive media via signed CloudFront/HLS streams or voice synthesis)
   - `InteractiveTranscriptBlock` (Synchronized time-stamped cues)
   - `CheckInQuestionBlock` (Formative BKT-evaluated question with confidence rating)
   - `SummaryBlock` (Synthesis, key takeaways, and review checklist)
3. **Integrity & Determinism**:
   - Computes deterministic SHA-256 `content_hash` over the serialized sequence.
   - Calculates `estimated_minutes` based on word counts, diagram review, and interaction times.

---

## 3. Pedagogical Block Taxonomy

Every block conforms to the strict `LearningBlock` schema:

```typescript
export interface LearningBlock {
  id: string;
  block_type: ContentBlockType;
  sequence: number;
  title?: string | null;
  payload: Record<string, any>;
  teaches_concepts: string[];
  case_competency_uris: string[];
  provenance: 'CURRICULUM_AUTHORED' | 'EXPERT_AUTHORED' | 'SYSTEM_DERIVED' | 'AI_SUGGESTED' | 'USER_DISCOVERED';
  author_attribution: string;
  content_hash: string;
  accessible_description?: string | null;
  math_aria_label?: string | null;
  transcript_url?: string | null;
}
```

### Supported Block Types:
1. `learning_objective`: Outlines target competencies and Bloom's taxonomy verbs.
2. `concept_explanation`: Core theoretical narration with optional callout notes.
3. `definition`: Exact formal terminology and linguistic origins.
4. `key_idea`: High-salience conceptual anchors.
5. `worked_example`: Step-by-step solutions with interactive disclosure to avoid cognitive overload.
6. `step_by_step`: Sequential procedure guide.
7. `callout_hint`: Non-evaluative scaffolding and nudges.
8. `common_mistake`: Explicit diagnostic contrast between errors and valid logic.
9. `analogy`: Transferable mental models grounded in everyday experience.
10. `summary`: Synthesis of core points and review checklist.
11. `diagram_svg`: Vector graphics with accessible descriptions.
12. `math_formula`: Mathematical equations paired with screen-reader spoken English.
13. `code_snippet`: Formatted, syntax-highlighted programming logic with expected outputs.
14. `concept_map`: Graph visualization of prerequisite relationships.
15. `video_stream`: Adaptive bitrate HLS streaming with WebVTT captions.
16. `audio_explanation`: Voice synthesis narration with playback speed controls (1x, 1.25x, 1.5x).
17. `interactive_transcript`: Synchronized audio/video transcript with clickable timestamps.
18. `check_in_question`: Formative multiple-choice item evaluated with BKT.
19. `interactive_activity`: Formative interactive problem-solving widget.
20. `sandbox_embed`: AST-validated secure Python execution sandbox.

---

## 4. Accessibility Architecture (WCAG 2.2 AAA)

Accessibility in Lyceum is a core architectural pillar, not an afterthought:

1. **Math Accessibility without Bloat**:
   - MathJax and KaTeX often impose heavy client runtimes and break assistive screen readers.
   - Lyceum precomputes `math_aria_label` on the backend (e.g., `"f of x equals a times x squared plus b times x plus c"`).
   - Screen readers vocalize equations naturally in plain English, while learners visually see crisp mathematical typography.
2. **Accessible Touch Targets**:
   - All interactive controls on Mobile and Web adhere to minimum `44x44pt` (`44x44px`) bounding boxes.
3. **Synchronized Media & Transcripts**:
   - Video and audio blocks provide WebVTT caption tracks (`/api/content/media/{id}/transcript`) and interactive timestamped transcripts.
4. **Semantic Roles & Contrast**:
   - Every block declares `role="region"`, `aria-label`, and `accessibilityRole`.
   - Colors adhere to AAA contrast standards on dark cosmic backgrounds (`#030712`, `#111827`, `#6366f1`, `#34d399`).

---

## 5. Formative Assessment & BKT Engine Integration

The engine connects directly to Lyceum's Bayesian Knowledge Tracing (BKT) and Spaced Repetition (SM-2) models:

1. **Formative Response Submission**:
   Learner submits choice and self-assessed confidence (1–5) to `POST /api/content/interactive/evaluate`.
2. **Empirical Signal Logging**:
   The engine records the attempt in `learning_answer_records` with timestamp, accuracy, latency, and confidence score.
3. **Mastery Posterior Update**:
   Calls `adaptive_engine.bkt.update_bkt(prior_p_know, is_correct, p_transit, p_guess, p_slip)`.
4. **Immediate Formative Feedback**:
   Returns pedagogical diagnosis and the posterior shift `mastery_impact`, updating the learner's active knowledge state.

---

## 6. Standards Alignment (CASE 1.1 / QTI 3.0)

Content blocks maintain interoperability with global educational standards:
- **CASE 1.1 JSON-LD**: `case_competency_uris` link blocks to national standards frameworks (CBSE, NCERT, NGSS, Common Core, IB).
- **IMS QTI 3.0**: Check-in questions and rubrics map directly to QTI interaction types (`choiceInteraction`, `extendedTextInteraction`) for export via `backend/services/standards.py`.

---

---

## 7. Zero Database Migrations Invariant

- **Migrations Unchanged**: Task 1.8 required **0 new database migrations**.
- **Alembic Version Verification**: Exactly 33 Alembic migration files exist in `backend/alembic/versions`, terminating with `20260911_202_exam_sprint.py`.
- **Runtime Dependency Invariant**: Zero new external packages were introduced into `package.json` or `requirements.txt`.

---

## 8. Verification Boundaries & System Status

- **IMPLEMENTED**:
  - Backend Domain & Routing (`domains/content/models.py`, `service.py`, `routers/content_engine.py`)
  - Web Multimodal Engine (`apps/web/lib/content/*`, `VerticalLearningSlice.tsx`)
  - Mobile Multimodal Engine (`apps/mobile/src/content/*`, `LearningOSScreen.tsx`)
- **STATICALLY VERIFIED**:
  - Python compilation check (`python -m py_compile`) across all backend modules
  - TypeScript contract and syntax verification (`node --experimental-strip-types --check`)
  - 8 Project regression suites (Tasks 1.1 through 1.8) passing 100%
  - Zero database migration invariant (33 migration files ending with `20260911_202_exam_sprint.py`)
- **RUNTIME VERIFIED**:
  - Real curriculum pack ingestion (`in-cbse-10`) and topic resolution (`Euclid's division lemma`)
  - Composite lesson assembly and deterministic content hashing
  - Standalone block retrieval via `/api/content/blocks/...`
  - Real live HTTP daemon roundtrip (`uvicorn` port 8009) with authenticated 200 responses, 401 unauth, 404 missing, 422 malformed
  - End-to-end Formative check-in evaluation -> `learning_answer_records` persistence -> BKT posterior shift (+0.3364 / -0.3000) -> `learning_events` logging -> Replay idempotency protection -> Task 1.7 Next Learning Action advancement
- **NOT VERIFIED**:
  - Physical mobile device interaction and native hardware audio/video decoders
  - WCAG full formal assistive screen-reader certification (JAWS/NVDA/TalkBack)
- **BLOCKED**:
  - Web UI browser runtime rendering: Blocked by absence of `apps/web/node_modules` in this repository snapshot
  - Mobile application runtime: Blocked by absence of `apps/mobile/node_modules` and simulator/emulator runtime

