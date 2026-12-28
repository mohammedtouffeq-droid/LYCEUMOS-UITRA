"""Institution and section are separate boundaries. No demo records enter these tables."""
from sqlalchemy import Column, ForeignKey, Integer, String, Table, Text, CheckConstraint
from .core import metadata

sections = Table(
    "school_sections", metadata,
    Column("id", Integer, primary_key=True),
    Column("institution_id", ForeignKey("institutions.id"), nullable=False, index=True),
    Column("teacher", ForeignKey("users.user_id"), nullable=False),
    Column("name", String(90), nullable=False),
    Column("subject", String(80), nullable=False),
)
roster = Table(
    "school_roster", metadata,
    Column("section_id", ForeignKey("school_sections.id"), primary_key=True),
    Column("student", ForeignKey("users.user_id"), primary_key=True),
)
tasks = Table(
    "school_tasks", metadata,
    Column("id", Integer, primary_key=True),
    Column("section_id", ForeignKey("school_sections.id"), nullable=False, index=True),
    Column("title", String(140), nullable=False),
    Column("prompt", Text, nullable=False),
    Column("created", String, nullable=False),
)
work = Table(
    "school_work", metadata,
    Column("task_id", ForeignKey("school_tasks.id"), primary_key=True),
    Column("student", ForeignKey("users.user_id"), primary_key=True),
    Column("answer", Text, nullable=False),
    Column("submitted", String),
    Column("version", Integer, nullable=False, server_default="1"),
    Column("score", Integer),
    Column("feedback", Text),
    Column("graded", String),
    CheckConstraint("score IS NULL OR (score >= 0 AND score <= 100)", name="ck_school_score"),
)
questions = Table(
    "school_questions", metadata,
    Column("id", Integer, primary_key=True),
    Column("section_id", ForeignKey("school_sections.id"), nullable=False, index=True),
    Column("student", ForeignKey("users.user_id"), nullable=False),
    Column("question", Text, nullable=False),
    Column("reply", Text),
    Column("created", String, nullable=False),
)
