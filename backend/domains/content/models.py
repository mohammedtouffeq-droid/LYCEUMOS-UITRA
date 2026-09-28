"""Lyceum Learning OS: Multimodal Learning Content Domain Models.

Defines canonical typed blocks, lesson compositions, provenance tags, and evaluation
contracts across the Universal Learning OS.
"""

from __future__ import annotations

from enum import Enum
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

from domains.learning_os_core import PrerequisiteSource


class ContentBlockType(str, Enum):
    """Canonical classification of multimodal learning blocks."""
    # Core Pedagogical Blocks
    LEARNING_OBJECTIVE = "learning_objective"
    CONCEPT_EXPLANATION = "concept_explanation"
    DEFINITION = "definition"
    KEY_IDEA = "key_idea"
    WORKED_EXAMPLE = "worked_example"
    STEP_BY_STEP = "step_by_step"
    CALLOUT_HINT = "callout_hint"
    COMMON_MISTAKE = "common_mistake"
    ANALOGY = "analogy"
    SUMMARY = "summary"

    # Visual & Symbolic Blocks
    DIAGRAM_SVG = "diagram_svg"
    MATH_FORMULA = "math_formula"
    CODE_SNIPPET = "code_snippet"
    CONCEPT_MAP = "concept_map"

    # Rich Media Blocks
    VIDEO_STREAM = "video_stream"
    AUDIO_EXPLANATION = "audio_explanation"
    INTERACTIVE_TRANSCRIPT = "interactive_transcript"

    # Formative Interactive Blocks
    CHECK_IN_QUESTION = "check_in_question"
    INTERACTIVE_ACTIVITY = "interactive_activity"
    SANDBOX_EMBED = "sandbox_embed"


class LearningBlock(BaseModel):
    """Atomic, reusable, accessible multimodal learning block."""
    id: str = Field(..., description="Unique immutable block identifier")
    block_type: ContentBlockType = Field(..., description="Semantic block type")
    sequence: int = Field(default=0, description="Ordinal position in the lesson")
    title: Optional[str] = Field(default=None, description="Optional block header")
    payload: Dict[str, Any] = Field(default_factory=dict, description="Block-specific structured payload")

    # Pedagogical Alignment & Standards Interoperability (CASE / 1EdTech)
    teaches_concepts: List[str] = Field(default_factory=list, description="Target concept names taught by this block")
    case_competency_uris: List[str] = Field(default_factory=list, description="CASE 1.1 competency standard URIs")

    # Provenance & Trust Hierarchy (Task 1.6 preserved)
    provenance: PrerequisiteSource = Field(
        default=PrerequisiteSource.CURRICULUM_AUTHORED,
        description="Source tier for this block (curriculum, expert, system, ai, user)"
    )
    author_attribution: str = Field(
        default="Official Curriculum Authority",
        description="Transparent authorship disclosure"
    )
    content_hash: str = Field(..., description="SHA-256 integrity hash of the block content")

    # Accessibility & Universal Design (WCAG 2.2 AA)
    accessible_description: Optional[str] = Field(
        default=None,
        description="Alternative spoken/screen-reader exposition for visual or complex blocks"
    )
    math_aria_label: Optional[str] = Field(
        default=None,
        description="Spoken plain-English text for mathematical formulas"
    )
    transcript_url: Optional[str] = Field(
        default=None,
        description="URI for WebVTT caption file or textual transcript"
    )


class CompositeLesson(BaseModel):
    """Complete, sequenced multimodal lesson composed of typed learning blocks."""
    pack_id: str = Field(..., description="Associated curriculum pack ID")
    topic_slug: str = Field(..., description="Canonical topic slug")
    title: str = Field(..., description="Human-readable lesson title")
    subject: str = Field(..., description="Academic subject name")
    unit: str = Field(..., description="Curricular unit name")
    version: str = Field(default="1.0.0", description="Semantic version of lesson")
    content_hash: str = Field(..., description="SHA-256 hash of entire composite lesson")
    estimated_minutes: int = Field(default=15, ge=1, le=120, description="Estimated study duration")
    blocks: List[LearningBlock] = Field(default_factory=list, description="Ordered multimodal blocks")
    downloads: Dict[str, str] = Field(default_factory=dict, description="Downloadable resources (PDF, notes.md)")
    resources: Dict[str, str] = Field(default_factory=dict, description="External references & links")


class CheckInEvaluationRequest(BaseModel):
    """Submission payload for an interactive check-in question."""
    pack_id: str
    topic_slug: str
    block_id: str
    answer: Any
    confidence: int = Field(default=3, ge=1, le=5)


class CheckInEvaluationResult(BaseModel):
    """Grading and mastery impact response for an interactive check-in."""
    block_id: str
    is_correct: bool
    feedback: str
    mastery_impact: float
    next_recommended_block_id: Optional[str] = None
