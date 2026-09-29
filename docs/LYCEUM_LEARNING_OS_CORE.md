# Lyceum Learning OS Core: Curriculum + Learning Graph Foundation

## 1. Architectural Mission & Overview

**Lyceum** is a long-term, global, production-grade Universal Learning OS. It does not treat education as a collection of static course pages or simple video playlists. Rather, it models human learning as a continuous, dynamic navigation through an interconnected universe of knowledge:

$$\text{GOAL} \longrightarrow \text{PREREQUISITES} \longrightarrow \text{KNOWLEDGE GRAPH} \longrightarrow \text{CURRICULUM} \longrightarrow \text{LEARNING PATH} \longrightarrow \text{LESSON} \longrightarrow \text{PRACTICE} \longrightarrow \text{ASSESSMENT} \longrightarrow \text{MASTERY} \longrightarrow \text{PROGRESS} \longrightarrow \text{NEXT BEST LEARNING ACTION}$$

This document establishes the canonical learning domain model, typed graph relationships, prerequisite intelligence with strict source provenance, multi-dimensional mastery formulation, and universal accessibility foundations across **Backend (`backend/`)**, **Web (`apps/web`)**, and **Mobile (`apps/mobile`)**.

---

## 2. Canonical Learning Domain Model

The Lyceum domain model establishes 21 canonical entities without duplicating existing V23 concepts:

| Entity | Definition & Conceptual Scope | Canonical Source / Storage | V23 Compatibility Mapping |
|---|---|---|---|
| **LearningGoal** | High-level learner outcome (e.g. "Pass Cambridge IGCSE Physics", "Become Full-Stack Software Engineer") | `backend/database/schema_core.py:study_goals` | Reuses `/api/os/goal` and `study_goals` |
| **LearningDomain** | Universal realm of learning: `school`, `college`, `skills`, `career`, `lifelong` | `backend/routers/universal_learning.py` | Reuses `LEARNING_DOMAINS` |
| **Subject** | Broad academic discipline or domain area (e.g. "Mathematics", "Organic Chemistry") | `backend/database/schema_core.py:courses.subject` | Reuses course subjects & curriculum pack subjects |
| **Skill** | Practical, verifiable capability (e.g. "Recursion", "Quadratic Factoring") | `backend/database/schema_platform.py:skills` | Reuses `skills` & `learner_skill_mastery` |
| **Concept** | Atomic cognitive knowledge node | `backend/database/schema_core.py:knowledge_concepts` | Reuses `knowledge_concepts` |
| **Prerequisite** | Dependency relation stating Node A must precede Node B | `backend/database/schema_core.py:concept_edges` | Reuses `concept_edges` with typed provenance |
| **LearningNode** | Universal graph abstraction wrapping any knowledge entity | `backend/domains/learning_os_core.py:LearningNode` | Unified node wrapper across subjects/topics/concepts |
| **LearningEdge** | Directed relationship between learning nodes | `backend/domains/learning_os_core.py:LearningEdge` | Enriched typed edge wrapper |
| **Curriculum** | Published, versioned academic syllabus | `backend/curriculum_data/packs.json`, `schema_platform:curricula` | Reuses 23 international curriculum packs |
| **CurriculumUnit** | Sub-division within a curriculum subject | `packs.json:subjects[].units` | Reuses syllabus units |
| **Course** | Instructional curriculum cohort or classroom container | `backend/database/schema_core.py:courses` | Reuses `courses` |
| **Module** | Curricular sequence grouping within a course | `backend/domains/learning_os_core.py:Module` | Architectural wrapper for course note sequences |
| **Lesson** | Pedagogical instruction and worked examples for a topic | `backend/curriculum_engine.py:topic_assets` | Reuses `topic_assets()['lesson']` |
| **LearningActivity**| Interaction event (lesson study, practice, quiz, lab run) | `backend/database/schema_core.py:learning_events` | Reuses `learning_events` |
| **Practice** | Targeted exercise set for knowledge consolidation | `backend/routers/nextgen_learning.py:PracticeRequest` | Reuses `/api/nextgen/practice/*` |
| **Assessment** | Summative or formative evaluation instrument | `backend/database/schema_core.py:quizzes` | Reuses `quizzes` & `/api/nextgen/practice/session` |
| **Question** | Atomic evaluation item with choices and explanation | `backend/database/schema_core.py:questions` | Reuses `questions` & nextgen templates |
| **Project** | Authentic applied problem solving submission | `backend/database/schema_platform.py:projects` | Reuses `projects` & `project_submissions` |
| **MasteryRecord** | Multi-dimensional capability score ($p_{\text{known}}$, accuracy, confidence) | `backend/database/schema_core.py:learner_skill_mastery` | Reuses `learner_skill_mastery` & BKT |
| **LearningPath** | Ordered sequence of learning nodes and actions | `backend/database/schema_core.py:learning_paths` | Reuses `learning_paths` & `path_steps` |
| **LearnerState** | Consolidated progress snapshot, gaps, and next action | `backend/domains/learning_os_core.py:LearnerState` | Reuses `/api/learning-graph` & `/api/os/overview` |

---

## 3. Learning Graph & Typed Relationship Model

The Lyceum Learning Graph connects learning nodes through 10 formal, typed relationships:

```
                          [PART_OF]
        (Curriculum) ------------------> (Subject)
                                             |
                                             | [PART_OF]
                                             v
                                           (Unit)
                                             |
                                             | [TEACHES]
                                             v
        (Prerequisite Concept) ----------> (Target Concept)
                         [PREREQUISITE_OF]   |
                                             | [PRACTICES]
                                             v
                                         (Practice)
                                             |
                                             | [ASSESSES]
                                             v
                                        (Assessment)
                                             |
                                             | [REINFORCES]
                                             v
                                      (Mastery Record)
```

### The 10 Canonical Relationships
1. **`PREREQUISITE_OF`**: Node A must be understood before Node B can be successfully learned. Evaluates whether Node A is currently blocking Node B.
2. **`DEPENDS_ON`**: Inverse direction of `PREREQUISITE_OF`.
3. **`RELATED_TO`**: Conceptual affinity without sequential dependency (cross-disciplinary connection).
4. **`PART_OF`**: Hierarchical structural containment (Concept $\rightarrow$ Topic $\rightarrow$ Unit $\rightarrow$ Subject).
5. **`TEACHES`**: Instructional material (Lesson, Note, Video, Lab) delivers knowledge of a Concept or Skill.
6. **`PRACTICES`**: Interactive activity provides deliberate practice for a Concept or Skill.
7. **`ASSESSES`**: Quiz, exam, or lab evaluates proficiency in a Concept or Skill.
8. **`BUILDS`**: Direct scaffolding accelerator where mastering A significantly accelerates B.
9. **`REINFORCES`**: Spaced retrieval practice preventing cognitive decay of A during study of B.
10. **`LEADS_TO`**: Recommended curricular progression path between related concepts.

---

## 4. Prerequisite Intelligence & AI Boundary Provenance

A fundamental architectural principle of Lyceum is that **generative AI must never silently redefine authoritative curriculum truth**. 

Every prerequisite relationship is tagged with its provenance tier:

```typescript
export type PrerequisiteSource =
  | 'CURRICULUM_AUTHORED'  // Official board/institution syllabus (authoritative)
  | 'EXPERT_AUTHORED'      // Verified educator or subject matter expert (authoritative)
  | 'SYSTEM_DERIVED'       // Deterministic algorithmic/structural derivation (verifiable)
  | 'AI_SUGGESTED'         // Generative LLM prediction (unverified; advisory only)
  | 'USER_DISCOVERED';     // Learner self-reported bookmark or custom path
```

### Safety & Authority Invariants
- **Gating Authority**: Only `CURRICULUM_AUTHORED` and `EXPERT_AUTHORED` prerequisites can block curriculum progression or examination eligibility.
- **AI Suggested Containment**: When generative models propose prerequisite links, they are saved as `AI_SUGGESTED` with `verified: false`. They appear in the UI with distinct advisory tags and cannot lock course advancement.
- **Explainability**: Graph traversal provides deterministic explanations (`"A is blocking B because A has mastery <55% and is an authored prerequisite of B"`).

---

## 5. Curriculum Engine Architecture

Lyceum supports multiple curriculum paradigms across global jurisdictions:
- **Structured Curriculum**: Standard school/college syllabi with fixed chapters, exam codes, and sequential units (e.g., Cambridge IGCSE, CBSE, US Common Core).
- **Self-Paced Curriculum**: Open knowledge networks where learners explore prerequisites at their own speed.
- **Adaptive Curriculum**: Graph-steered pathways that route learners to remedial foundation repairs when gaps are detected.
- **Competency-Based Curriculum**: Progression gated on empirical mastery demonstration rather than seat time.
- **Project-Based Curriculum**: Problem-driven journeys culminating in portfolio artifacts.

### International Coverage in Canonical V23
The versioned curriculum catalog (`backend/curriculum_data/packs.json`) contains 23 authoritative packs across 8 jurisdictions:
- **US**: US Common Core (ELA + Mathematics)
- **GB**: Cambridge IGCSE, UK GCSE Core Subjects
- **INT**: IB Middle Years Programme (MYP)
- **AU**: Australian Curriculum Secondary
- **PK**: Pakistan FBISE SSC-II, Punjab Pakistan Matric
- **BD**: Bangladesh Secondary / SSC
- **NP**: Nepal SEE
- **IN**: CBSE Class 10, ICSE Class 10, Maharashtra SSC, Telangana SSC, UP Board, Bihar Board, Tamil Nadu SSLC, Punjab Board, ISC Class 12, CBSE Class 12
- **Higher Education Foundations**: BSc Foundation, BCom Foundation, Engineering Foundation, Medical Foundation

---

## 6. Multi-Dimensional Mastery Model

Lyceum rejects reducing learner progress to a trivial percentage bar (`progress = percentage`). Mastery is multi-dimensional and evidence-based:

$$M = \text{clamp}\left( \text{accuracy} \times 0.75 + \text{recent\_accuracy} \times 0.15 + \text{evidence\_confidence} \times 0.10 \right)$$

1. **Empirical Accuracy**: Correctness ratio across evaluated attempts.
2. **Bayesian Knowledge Tracing ($p_{\text{known}}$)**: Latent state estimation using deterministic BKT parameters (`pLearn = 0.1`, `pGuess = 0.2`, `pSlip = 0.1`) implemented in `backend/services/adaptive_engine.py:bkt`.
3. **Evidence Weight**: Confidence scales with observation volume (saturating at 8 repeated trials).
4. **Spaced Retrieval Decay (SM-2)**: Deterministic SuperMemo-2 algorithm (`backend/services/adaptive_engine.py:sm2`) computes repetition intervals ($1, 6, I \times EF$). Overdue reviews trigger review recommendations.
5. **Mastery States**:
   - `unseen`: No attempts recorded ($0$ evidence).
   - `gap`: Critical misconception ($<55\%$) requiring foundation repair.
   - `developing`: Progress demonstrated ($55\% - 79\%$).
   - `mastered`: High accuracy ($\ge 80\%$) across multiple verified attempts.

---

## 7. Universal Web & Mobile Experience Parity

### Semantic Learning Graph (Accessibility Invariant)
Visual force-directed nodes and cosmic orbit maps are engaging, but must **never** be the exclusive interface to the learning graph. 

Every graph visualization is paired with a semantic tree alternative:
- **Web (`apps/web/lib/learning/SemanticLearningGraph.tsx`)**:
  - Semantic HTML with ARIA `role="tree"`, `role="treeitem"`, `aria-expanded`, and `aria-selected`.
  - Full keyboard navigation (Arrow Up/Down, Left/Right for expand/collapse, Enter/Space for selection).
- **Mobile (`apps/mobile/src/learning/MobileSemanticLearningGraph.tsx`)**:
  - Touch-optimized hierarchical list with minimum 44x44 pt touch targets.
  - Dynamic font scaling (`allowFontScaling={true}`, `maxFontSizeMultiplier={1.8}`).
  - Accessible screen reader traits (`accessibilityRole="button"`, `accessibilityHint`).

### Reusable Experience Primitives
- **`PrerequisiteChainView` / `MobilePrerequisiteChain`**: Visual & semantic step-by-step indicator distinguishing blocking gaps, satisfied foundations, and next eligible concepts.
- **`LearningNodeCard` / `MobileLearningNodeCard`**: Standardized touch/click card representing any node in grids and rails using Task 1.5 design tokens.

---

## 8. Verification Status & Claim Classification

| Architecture Claim | Classification | Evidence & Automated Check |
|---|---|---|
| Canonical 21 Domain Entities Defined | **IMPLEMENTED** | `backend/domains/learning_os_core.py`, `apps/web/lib/learning/types.ts`, `apps/mobile/src/learning/types.ts` |
| 10 Typed Graph Relationships | **IMPLEMENTED** | Verified in Python & TypeScript enums |
| 5-Tier Prerequisite Provenance & AI Boundary | **IMPLEMENTED** | Explicit source enums and filtering utilities |
| Multi-Dimensional Mastery & BKT Foundation | **IMPLEMENTED** | `backend/services/adaptive_engine.py`, `apps/web/lib/learning/mastery.ts` |
| Semantic Accessible Graph Component (Web) | **IMPLEMENTED** | `apps/web/lib/learning/SemanticLearningGraph.tsx` with ARIA tree roles |
| Semantic Accessible Graph Component (Mobile) | **IMPLEMENTED** | `apps/mobile/src/learning/MobileSemanticLearningGraph.tsx` with 44pt touch targets |
| Zero Destructive DB Schema Migrations | **STATICALLY VERIFIED** | `backend/alembic/versions` untouched; existing schema reused 100% |
| Regression Test Suites (Tasks 1.1–1.5) | **STATICALLY VERIFIED** | All 5 previous verification scripts pass cleanly (0 errors) |
| Native TypeScript Check on All New TS Modules | **STATICALLY VERIFIED** | `node --experimental-strip-types --check` exited with code 0 |
| Python Compilation on Domain Core | **STATICALLY VERIFIED** | `python -m py_compile` exited with code 0 |
| Runtime Graph Traversal Under Live Browser/Mobile | **EXPLICITLY NOT EXECUTED** | No live Next.js dev server, Expo mobile simulator, or FastAPI server spun up in headless environment |
| Phase 2+ Page-by-Page Screen Migrations | **FUTURE** | Existing pages preserved; new components ready for staged adoption |
