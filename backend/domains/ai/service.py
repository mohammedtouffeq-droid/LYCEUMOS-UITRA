"""AI domain facade. Providers remain replaceable through AIProvider."""
from services.ai_provider import get_provider
from services.global_engine import run_ai_workflow, enqueue_ai_workflow
__all__ = ["get_provider", "run_ai_workflow", "enqueue_ai_workflow"]
