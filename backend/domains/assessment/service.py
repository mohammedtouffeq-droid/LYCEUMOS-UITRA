"""Assessment domain facade. HTTP routers must not own grading rules."""
import database

def submit_exam(attempt_id: int, learner_id: str, answers: dict[str, str]):
    return database.submit_exam(attempt_id, learner_id, answers)
