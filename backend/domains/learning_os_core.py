"""Lyceum Learning OS Core: Canonical Learning Domain & Graph Architecture.

Establishes the typed domain models, relationship taxonomy, prerequisite intelligence,
curriculum abstractions, and multi-dimensional mastery contracts across the Universal
Learning OS, preserving 100% backward compatibility with canonical V23 engines.
"""

from __future__ import annotations

from enum import Enum
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


# ============================================================================
# 1. GRAPH RELATIONSHIP TAXONOMY
# ============================================================================

class RelationshipType(str, Enum):
    """Canonical typed graph relationships between learning entities."""
    PREREQUISITE_OF = "PREREQUISITE_OF"  # Node A must be understood before Node B
    DEPENDS_ON = "DEPENDS_ON"            # Inverse of PREREQUISITE_OF
    RELATED_TO = "RELATED_TO"            # Conceptual affinity without strict sequence
    PART_OF = "PART_OF"                  # Hierarchical structural containment
    TEACHES = "TEACHES"                  # Instructional content delivers concept/skill
    PRACTICES = "PRACTICES"              # Activity exercises concept/skill
    ASSESSES = "ASSESSES"                # Evaluation verifies concept/skill
    BUILDS = "BUILDS"                    # Direct accelerator/scaffolding
    REINFORCES = "REINFORCES"            # Spaced review prevents memory decay
    LEADS_TO = "LEADS_TO"                # Recommended curricular pathway


# ============================================================================
# 2. PREREQUISITE SOURCE & AI BOUNDARY PROVENANCE
# ============================================================================

class PrerequisiteSource(str, Enum):
    """Provenance tiers for prerequisite dependencies.
    
    AI suggestions are strictly non-authoritative and require verification before
    gating curriculum progression.
    """
    CURRICULUM_AUTHORED = "CURRICULUM_AUTHORED"  # Official educational board/institution syllabus
    EXPERT_AUTHORED = "EXPERT_AUTHORED"          # Verified educator or subject matter expert
    SYSTEM_DERIVED = "SYSTEM_DERIVED"            # Deterministic algorithmic or structural derivation
    AI_SUGGESTED = "AI_SUGGESTED"                # Generative/probabilistic model inference (unverified)
    USER_DISCOVERED = "USER_DISCOVERED"          # Learner self-reported dependency or bookmark


# ============================================================================
# 3. CANONICAL DOMAIN ENTITIES
# ============================================================================

class LearningDomainType(str, Enum):
    """High-level realm of universal learning."""
    SCHOOL = "school"
    COLLEGE = "college"
    SKILLS = "skills"
    CAREER = "career"
    LIFELONG = "lifelong"


class LearningNodeType(str, Enum):
    """Categorization of a node within the universal learning graph."""
    GOAL = "goal"
    DOMAIN = "domain"
    SUBJECT = "subject"
    SKILL = "skill"
    CONCEPT = "concept"
    CURRICULUM = "curriculum"
    UNIT = "unit"
    COURSE = "course"
    MODULE = "module"
    LESSON = "lesson"
    ACTIVITY = "activity"
    PRACTICE = "practice"
    ASSESSMENT = "assessment"
    PROJECT = "project"


class MasteryStatus(str, Enum):
    """Empirical status based on multi-dimensional evidence."""
    UNSEEN = "unseen"          # No attempt records
    GAP = "gap"                # Evidence demonstrates critical misunderstanding (<55%)
    DEVELOPING = "developing"  # Demonstrating progress, consolidation needed (55-79%)
    MASTERED = "mastered"      # Consistent evidence of retention and transfer (>=80%)


class LearningGoal(BaseModel):
    id: str
    student_id: str
    title: str = Field(..., min_length=2, max_length=180)
    target_date: Optional[str] = None
    target_role: Optional[str] = None
    status: Literal["active", "completed", "paused"] = "active"
    domain: LearningDomainType = LearningDomainType.LIFELONG
    created_at: str


class LearningDomain(BaseModel):
    id: LearningDomainType
    label: str
    description: str
    active_subjects_count: int = 0


class Subject(BaseModel):
    id: str
    name: str
    domain: LearningDomainType
    description: Optional[str] = None
    icon: Optional[str] = None


class Skill(BaseModel):
    id: str
    name: str
    category: str
    domain: LearningDomainType = LearningDomainType.SKILLS
    syllabus_path: Optional[str] = ""


class Concept(BaseModel):
    id: str
    name: str
    subject_id: Optional[str] = None
    note_id: Optional[int] = None
    keywords: List[str] = Field(default_factory=list)
    description: Optional[str] = None


class LearningEdge(BaseModel):
    from_node_id: str
    to_node_id: str
    relation: RelationshipType
    source: PrerequisiteSource = PrerequisiteSource.SYSTEM_DERIVED
    confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    blocking: bool = False
    verified: bool = True
    metadata: Dict[str, Any] = Field(default_factory=dict)


class LearningNode(BaseModel):
    id: str
    title: str
    kind: LearningNodeType
    domain: LearningDomainType
    description: Optional[str] = None
    subject: Optional[str] = None
    mastery: Optional[float] = None
    status: MasteryStatus = MasteryStatus.UNSEEN
    metadata: Dict[str, Any] = Field(default_factory=dict)


class Prerequisite(BaseModel):
    prerequisite_node_id: str
    target_node_id: str
    source: PrerequisiteSource
    confidence: float = 1.0
    is_blocking: bool = True
    recommended_reason: Optional[str] = None


class Curriculum(BaseModel):
    id: str
    name: str
    country_code: str
    region_code: Optional[str] = None
    education_level: str
    source_authority: Optional[str] = None
    version: str = "2026.08.1"
    curriculum_type: Literal["structured", "self_paced", "adaptive", "competency_based", "project_based"] = "structured"
    subjects: List[Dict[str, Any]] = Field(default_factory=list)


class CurriculumUnit(BaseModel):
    id: str
    curriculum_id: str
    subject_id: str
    name: str
    sequence_order: int
    topics: List[str] = Field(default_factory=list)


class Course(BaseModel):
    id: int
    teacher_id: str
    title: str
    subject: str
    created_at: str


class Module(BaseModel):
    id: str
    course_id: int
    title: str
    sequence: int


class Lesson(BaseModel):
    id: str
    module_id: Optional[str] = None
    course_id: Optional[int] = None
    title: str
    outline: List[str] = Field(default_factory=list)
    solved_example: Optional[str] = None
    resources: Dict[str, Any] = Field(default_factory=dict)


class LearningActivity(BaseModel):
    id: str
    node_id: str
    activity_type: Literal["lesson", "practice", "assessment", "lab", "review"]
    title: str
    estimated_minutes: int = 15


class Practice(BaseModel):
    id: str
    topic: str
    difficulty: Literal["auto", "easy", "medium", "hard"] = "auto"
    formats: List[str] = Field(default_factory=lambda: ["mcq", "short_answer", "ordering"])
    questions_count: int = 10


class Question(BaseModel):
    id: str
    format: Literal["mcq", "multi_select", "short_answer", "true_false", "ordering"]
    prompt: str
    choices: Optional[List[str]] = None
    correct_answer: Optional[Any] = None
    explanation: Optional[str] = None
    difficulty: str = "medium"


class Assessment(BaseModel):
    id: str
    title: str
    course_id: Optional[int] = None
    duration_minutes: Optional[int] = None
    questions: List[Question] = Field(default_factory=list)


class Project(BaseModel):
    id: int
    course_id: int
    title: str
    description: str
    due_date: Optional[str] = None


class MasteryRecord(BaseModel):
    node_id: str
    accuracy: float = Field(..., ge=0.0, le=100.0)
    p_known: float = Field(default=0.3, ge=0.0, le=1.0)
    evidence_count: int = Field(default=0, ge=0)
    confidence: float = Field(default=0.0, ge=0.0, le=100.0)
    mastery_score: float = Field(..., ge=0.0, le=100.0)
    status: MasteryStatus
    last_evaluated_at: str
    next_review_date: Optional[str] = None
    interval_days: int = 1


class LearningPathStep(BaseModel):
    position: int
    node_id: str
    title: str
    action_type: Literal["learn", "practice", "repair", "retest", "advance", "review"]
    reason: str
    status: Literal["pending", "in_progress", "completed", "skipped"] = "pending"


class LearningPath(BaseModel):
    id: str
    student_id: str
    title: str
    goal_id: Optional[str] = None
    steps: List[LearningPathStep] = Field(default_factory=list)
    status: Literal["active", "completed", "paused"] = "active"
    created_at: str
    updated_at: str


class LearnerState(BaseModel):
    student_id: str
    active_goal: Optional[LearningGoal] = None
    current_path: Optional[LearningPath] = None
    completed_nodes_count: int = 0
    in_progress_nodes_count: int = 0
    mastered_count: int = 0
    gaps_count: int = 0
    prerequisite_gaps: List[Dict[str, Any]] = Field(default_factory=list)
    recommended_next_action: Optional[Dict[str, Any]] = None
    last_active_at: str


# ============================================================================
# 4. COMPATIBILITY BRIDGES TO EXISTING V23 ENGINES
# ============================================================================

def convert_v23_curriculum_pack(pack: Dict[str, Any]) -> Curriculum:
    """Safely map existing packs.json structure to canonical Curriculum schema."""
    return Curriculum(
        id=pack["id"],
        name=pack["name"],
        country_code=pack.get("country", "INT"),
        region_code=pack.get("region"),
        education_level=pack.get("level", "secondary"),
        source_authority=pack.get("source"),
        version="2026.08.1",
        curriculum_type="structured",
        subjects=pack.get("subjects", [])
    )


def map_v23_graph_node(node_dict: Dict[str, Any], domain: LearningDomainType = LearningDomainType.SCHOOL) -> LearningNode:
    """Map legacy learning_graph service nodes into canonical LearningNode."""
    status_str = node_dict.get("status", "unseen")
    status_map = {
        "unseen": MasteryStatus.UNSEEN,
        "gap": MasteryStatus.GAP,
        "developing": MasteryStatus.DEVELOPING,
        "mastered": MasteryStatus.MASTERED,
    }
    return LearningNode(
        id=str(node_dict.get("id")),
        title=node_dict.get("topic", "Untitled Topic"),
        kind=LearningNodeType.CONCEPT,
        domain=domain,
        subject=node_dict.get("subject"),
        mastery=node_dict.get("mastery"),
        status=status_map.get(status_str, MasteryStatus.UNSEEN),
        metadata={
            "note_id": node_dict.get("note_id"),
            "attempts": node_dict.get("attempts", 0),
            "confidence": node_dict.get("confidence", 0),
            "interest_alignment": node_dict.get("interest_alignment", 0.0),
        }
    )
