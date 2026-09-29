# Lyceum Learning OS Vertical Slice Architecture

## 1. Executive Summary & Objective

**Lyceum** is a universal, production-grade Global Learning OS. The objective of **Task 1.7** is to close the first genuine, end-to-end learner loop across Web, Mobile, and Backend:

```
Goal
  ↓
Curriculum Pack (Authoritative Global Data)
  ↓
Learning Path (Sequenced Topics)
  ↓
Next Best Learning Action (Deterministic & Explainable)
  ↓
Interactive Lesson
  ↓
Adaptive Multiformat Practice
  ↓
Mastery Evaluation (BKT & SM-2)
  ↓
Progress Telemetry (Zero-Fake Guarantee)
  ↓
Next Best Learning Action
```

This vertical slice connects the canonical V23 learning engines (`curriculum_engine.py`, `learning_graph.py`, `adaptive_engine.py`, `/api/nextgen/practice/*`) with the Phase 1 foundational architectures (Task 1.1 tokens, Task 1.2 accessibility, Task 1.3 application shell, Task 1.4 control center, Task 1.5 cosmic primitives, and Task 1.6 semantic knowledge graph).

---

## 2. Zero-Fake Statistics & Evidence-Based Guarantee

Prior to Task 1.7, mobile screens displayed hardcoded placeholder statistics (e.g. `7 days 🔥`, `1,240 XP`, `68%`, `4 due`). Under Task 1.7, all hardcoded fake metrics have been eradicated.

### 2.1 The Guiding Principle
1. **Zero Hallucinated Metrics**: Every percentage, streak count, mastery score, and completed topic count displayed in the UI is computed from verified backend database evidence.
2. **Zero Inferred Progression**: Lessons are only marked completed when an empirical `lesson_completed` event is recorded in `learning_events`.
3. **Empirical Knowledge Tracing**: Mastery is computed strictly using Bayesian Knowledge Tracing (BKT) on actual learner answer submissions stored in `learning_answer_records` and `learner_skill_mastery`.
4. **Honest Baseline Reporting**: If a learner is new or unauthenticated, the system displays `0 days`, `0 XP`, and `0% completed` with explicit explanatory copy explaining that metrics reflect empirical practice.

---

## 3. End-to-End Vertical Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor Learner as Learner (Web / Mobile)
    participant Cockpit as Learning OS Cockpit
    participant Backend as /api/os/loop & Domains
    participant Curriculum as Curriculum Engine
    participant Graph as Learning Graph Service
    participant Practice as Practice & Adaptive Engine
    participant DB as Canonical Database

    Learner->>Cockpit: Opens Learning OS
    Cockpit->>Backend: GET /api/os/loop/state
    Backend->>Curriculum: Load pack topics & metadata
    Backend->>Graph: Evaluate blocking gaps & weak topics
    Backend->>DB: Query completed lessons & BKT mastery
    Backend-->>Cockpit: Return Goal, Pack, Path, Next Action, Progress

    Learner->>Cockpit: Accepts Next Action ("Start Lesson")
    Cockpit->>Backend: GET /api/os/loop/lesson/{pack_id}/{topic_slug}
    Backend-->>Cockpit: Outline, example, resources, blocking check

    Learner->>Cockpit: Clicks "Complete Lesson"
    Cockpit->>Backend: POST /api/os/loop/complete-lesson
    Backend->>DB: Insert 'lesson_completed' event into learning_events
    Backend-->>Cockpit: Recomputed path & next action

    Learner->>Cockpit: Clicks "Adaptive Practice"
    Cockpit->>Practice: POST /api/nextgen/practice/session
    Practice-->>Cockpit: Multiformat questions (MCQ, short answer, etc.)

    Learner->>Cockpit: Submits answers + confidence ratings
    Cockpit->>Practice: POST /api/nextgen/practice/submit
    Practice->>DB: Update BKT & SM-2 in learner_skill_mastery & learning_answer_records
    Practice-->>Cockpit: Return score, updated mastery, mistakes & explanations
    Cockpit->>Backend: Refresh loop state
    Backend-->>Cockpit: Advanced next action & updated telemetry
```

---

## 4. Deterministic Next Best Action Algorithm

Rather than relying on non-deterministic LLM hallucinations or opaque recommendations, the Next Best Action engine evaluates learner state hierarchically:

```python
def determine_next_action(topics, completed_set, mastery_map, blocking_gaps, weak_topics):
    # Priority 1: Blocking Prerequisite Gaps
    for gap in blocking_gaps:
        return NextAction(
            type="repair_prerequisite",
            priority=1,
            title=f"Repair Prerequisite: {gap}",
            reason=f"Foundational requirement blocking downstream topics.",
            why_this_action=f"Graph evaluation indicates mastering '{gap}' is necessary before advancing.",
            action_cta="Repair Prerequisite"
        )

    # Priority 2: Weak / At-Risk Topics (Spaced Revision)
    for weak in weak_topics:
        return NextAction(
            type="practice_weakness",
            priority=2,
            title=f"Strengthen Mastery: {weak}",
            reason=f"Current BKT mastery is below target threshold.",
            why_this_action=f"Recent practice evidence shows retention risk. Practice now will reinforce memory consolidation.",
            action_cta="Practice Weakness"
        )

    # Priority 3: First Incomplete Topic in Curriculum Path
    for topic in topics:
        if topic not in completed_set:
            return NextAction(
                type="start_lesson",
                priority=3,
                title=f"Start Next Lesson: {topic}",
                reason="Next logical progression step in your curriculum path.",
                why_this_action=f"Prerequisites are satisfied. Ready to acquire new concept.",
                action_cta="Start Lesson"
            )

    # Priority 4: All Topics Completed
    return NextAction(
        type="curriculum_mastered",
        priority=4,
        title="Curriculum Path Completed",
        reason="All sequenced topics in this curriculum pack have been completed.",
        why_this_action="Advance to higher-level curriculum pack or run comprehensive assessment.",
        action_cta="Select Next Curriculum"
    )
```

Every action generated includes an explicit, learner-facing **"Why this action?"** explanation.

---

## 5. Canonical Database Schema (Zero Migrations Invariant)

Task 1.7 strictly adheres to the architectural constraint: **Zero new database migrations**. All evidence recording and state retrieval leverage existing canonical tables:

| Table | Purpose in Vertical Slice | Schema Impact |
| :--- | :--- | :--- |
| `learning_events` | Stores granular immutable event logs (`lesson_completed`, `pack_switched`, `assessment_started`) with JSON payload | Untouched |
| `learning_answer_records` | Empirical records of learner answers, question IDs, format, confidence ratings, and grading outcomes | Untouched |
| `learner_skill_mastery` | Persists BKT mastery parameters (`p_know`, `p_transit`, `p_slip`, `p_guess`) and SM-2 spaced repetition schedules | Untouched |
| `study_goals` | Stores the active learner goal title, target role, weekly minutes, and selected curriculum pack ID | Untouched |
| `user_settings` | Holds user preferences, selected UI theme, accessibility preferences, and default pack | Untouched |
| `product_state` | Fallback persistence for guest/unauthenticated learner sessions | Untouched |

**Alembic Invariant**: Exactly 33 migrations exist in `backend/alembic/versions`, ending with `20260911_202_exam_sprint.py`.

---

## 6. Cross-Platform Architectural Parity

### 6.1 Web Implementation (`apps/web`)
- **Hook**: [`apps/web/lib/learning/useLearningLoop.ts`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/lib/learning/useLearningLoop.ts)
  - Manages loop state, pack switching, lesson loading/completion, and practice session submission.
- **Cockpit Component**: [`apps/web/lib/learning/VerticalLearningSlice.tsx`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/lib/learning/VerticalLearningSlice.tsx)
  - Embeds the full vertical slice with Cosmic Design aesthetics (Task 1.5 tokens, translucent cards, glassmorphic accents, semantic badges).
  - Integrates interactive Next Best Action cockpit, active lesson drawer, adaptive practice modal/card with confidence stars, sequenced path stepper, and live telemetry widgets.
- **Container**: [`apps/web/app/learning-os/page.tsx`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/web/app/learning-os/page.tsx)
  - Features `VerticalLearningSlice` as primary cockpit while preserving advanced legacy modules (AI Socratic Tutor, Adaptive Assessment, Career OS, Trust & Safety) in a collapsible section.

### 6.2 Mobile Implementation (`apps/mobile`)
- **Hook**: [`apps/mobile/src/learning/useMobileLearningLoop.ts`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/mobile/src/learning/useMobileLearningLoop.ts)
  - Shares exact data contracts, types, and orchestration flows with the Web hook.
- **Cockpit Screen**: [`apps/mobile/src/screens/LearningOSScreen.tsx`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/mobile/src/screens/LearningOSScreen.tsx)
  - Responsive React Native cockpit rendering Goal switcher, horizontal pack carousel, Next Action card with "Why this action?" box, inline lesson viewer, multiformat practice runner with 1-5★ confidence ratings, and path step cards.
  - Strict compliance with Task 1.2 accessibility: 44x44pt minimum touch targets, high contrast text ratios, and explicit accessibility roles.
- **Progress Screen**: [`apps/mobile/src/screens/ProgressScreen.tsx`](file:///c:/Users/hp/Downloads/Lyceum_V23_GLOBAL_LEARNING_OS_BACKEND_VERIFIED%20%281%29_UNCHANGED_COPY/lyceum_release_work/apps/mobile/src/screens/ProgressScreen.tsx)
  - Eradicated all hardcoded fake stats (`7 days 🔥`, `1,240 XP`, `68%`, `4 due`).
  - Directly binds to live backend telemetry (`completed_count`, `total_count`, `completion_percentage`, `mastered_topics_count`, `weak_topics_count`, `gaps_count`, `average_mastery`, and empirical streak/XP).

---

## 7. Verification Boundaries & Execution Status

In accordance with strict platform policy:

1. **STATICALLY VERIFIED**:
   - Python compilation of `backend/domains/learning/vertical_slice.py` and `backend/routers/global_learning_os.py` (`python -m py_compile`).
   - TypeScript contract and syntax verification (`node --experimental-strip-types --check`) for all web and mobile hooks and barrels.
   - Exact Alembic migration count verification (33 files ending with `20260911_202_exam_sprint.py`).
   - Automated regression test suites across Tasks 1.1 through 1.6.

2. **RUNTIME EXECUTION**:
   - **EXPLICITLY NOT EXECUTED**: Live container booting, live network API roundtrips against a running FastAPI daemon, and physical mobile simulator runs were explicitly not executed during this phase.

3. **FUTURE ENHANCEMENTS**:
   - Task 1.8: Integrated Multimodal Content Engine & Dynamic Knowledge Tree Visualizer.
