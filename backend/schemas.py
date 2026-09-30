"""
schemas.py
----------
All Pydantic request models for the API, in one place. Previously these
were interleaved with 90 route handlers inside main.py; keeping them here
means a router only needs to import the handful of schemas it actually uses.
"""
from typing import Optional
from pydantic import BaseModel, Field, field_validator
from typing import Literal


class SignupRequest(BaseModel):
    email: Optional[str] = None
    user_id: str = Field(min_length=3, max_length=50, pattern=r"^[A-Za-z0-9_.-]+$")
    name: str = Field(min_length=1, max_length=100)
    role: Literal["student"] = "student"
    password: str = Field(min_length=8, max_length=128)

class LoginRequest(BaseModel):
    user_id: str = Field(min_length=2, max_length=150)
    password: str = Field(min_length=1, max_length=128)

class ProfileUpdateRequest(BaseModel):
    display_name: Optional[str] = Field(default=None, max_length=100)
    bio: Optional[str] = Field(default=None, max_length=500)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    education: Optional[str] = Field(default=None, max_length=150)
    institution: Optional[str] = Field(default=None, max_length=150)
    profile_visible: Optional[bool] = None

class PasswordChangeRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

class PasswordRecoveryRequest(BaseModel):
    username_or_email: str = Field(min_length=1, max_length=150)

class CourseCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    subject: str = Field(min_length=1, max_length=100)

class NoteCreate(BaseModel):
    course_id: int = Field(gt=0)
    title: str = Field(min_length=1, max_length=150)
    content: str = Field(min_length=1, max_length=50000)

class QuizGenerateRequest(BaseModel):
    note_id: int = Field(gt=0)
    title: str = Field(min_length=1, max_length=150)
    num_questions: int = Field(default=5, ge=1, le=20)
    difficulty: str = "medium"

class QuizSubmitRequest(BaseModel):
    answers: dict = Field(default_factory=dict, max_length=50)
    time_spent_seconds: dict = Field(default_factory=dict, max_length=50)

    @field_validator("answers")
    @classmethod
    def validate_answers(cls, value):
        for key, answer in value.items():
            if not str(key).isdigit() or answer not in ("A", "B", "C", "D"):
                raise ValueError("Answers must map question IDs to A, B, C, or D.")
        return value

class TutorAskRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10000)
    explain_level: str = "intermediate"

class FlashcardGenerateRequest(BaseModel):
    note_id: int = Field(gt=0)
    num_cards: int = Field(default=8, ge=1, le=20)

class PracticeGenerateRequest(BaseModel):
    note_id: Optional[int] = Field(default=None, gt=0)

class SelfRateRequest(BaseModel):
    rating: str

class GoalCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    target_date: str = Field(min_length=10, max_length=10)

class PreferenceRequest(BaseModel):
    preferred_level: str = "intermediate"
    daily_minutes: int = Field(default=30, ge=5, le=240)
    language: str = Field(default="en", min_length=2, max_length=10)

class ConceptBuildRequest(BaseModel):
    note_id: int = Field(gt=0)

class NotificationCreateRequest(BaseModel):
    user_id: str = Field(min_length=3, max_length=50)
    title: str = Field(min_length=1, max_length=150)
    message: str = Field(min_length=1, max_length=1000)
    kind: str = Field(default="info", min_length=1, max_length=30)

class PathCreateRequest(BaseModel):
    title: str = Field(default="My Smart Learning Path", min_length=3, max_length=180)

class SessionStartRequest(BaseModel):
    planned_minutes: int = Field(default=30, ge=5, le=240)

class SessionEndRequest(BaseModel):
    actual_minutes: int = Field(ge=1, le=480)
    focus_score: int = Field(ge=0, le=100)

class AssignmentCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    instructions: str = Field(default="", max_length=20000)
    due_date: str = Field(min_length=10, max_length=10)

class AssignmentSubmitRequest(BaseModel):
    content: str = Field(min_length=1, max_length=30000)

class AssignmentGradeRequest(BaseModel):
    score: int = Field(ge=0, le=100)
    feedback: str = Field(default="", max_length=10000)



class ExamQuestionRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=5000)
    question_type: str = Field(default="mcq", pattern=r"^(mcq|true_false|short_answer|numeric)$")
    options: list[str] = Field(default_factory=list, max_length=20)
    correct_answer: str = Field(min_length=1, max_length=1000)
    points: int = Field(default=1, ge=1, le=100)

class ExamCreateRequest(BaseModel):
    course_id: int = Field(gt=0)
    title: str = Field(min_length=1, max_length=180)
    duration_minutes: int = Field(default=60, ge=5, le=480)
    questions: list[ExamQuestionRequest] = Field(default_factory=list, max_length=100)

class ExamStartRequest(BaseModel):
    exam_id: int = Field(gt=0)

class ExamSubmitRequest(BaseModel):
    answers: dict[str, str] = Field(default_factory=dict)

class AttendanceRequest(BaseModel):
    student_id: str = Field(min_length=3, max_length=50)
    status: str = Field(min_length=4, max_length=20)
    date: str = Field(min_length=10, max_length=10)

class AnnouncementRequest(BaseModel):
    course_id: int = Field(gt=0)
    title: str = Field(min_length=1, max_length=180)
    message: str = Field(min_length=1, max_length=5000)

class LiveClassRequest(BaseModel):
    course_id: int = Field(gt=0)
    title: str = Field(min_length=1, max_length=180)
    starts_at: str = Field(min_length=10, max_length=40)
    duration_minutes: int = Field(default=60, ge=5, le=480)
    join_url: str = Field(default="", max_length=2000)

class ResourceRequest(BaseModel):
    course_id: int = Field(gt=0)
    title: str = Field(min_length=1, max_length=180)
    kind: str = Field(min_length=1, max_length=40)
    url: str = Field(default="", max_length=2000)
    description: str = Field(default="", max_length=5000)

class ProjectCreateRequest(BaseModel):
    course_id: int = Field(gt=0)
    title: str = Field(min_length=1, max_length=180)
    description: str = Field(default="", max_length=20000)
    due_date: str = Field(default="", max_length=10)

class ProjectSubmitRequest(BaseModel):
    content: str = Field(min_length=1, max_length=50000)

class SkillRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    category: str = Field(default="general", max_length=100)
    level: int = Field(default=0, ge=0, le=100)
    evidence: str = Field(default="", max_length=5000)

class CareerProfileRequest(BaseModel):
    target_role: str = Field(default="", max_length=180)
    interests: str = Field(default="", max_length=5000)

class CareerGoalRequest(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    target_date: str = Field(default="", max_length=10)

class CertificateIssueRequest(BaseModel):
    course_id: int = Field(gt=0)
    student_id: str = Field(min_length=3, max_length=50)
    title: str = Field(min_length=1, max_length=180)

class ResearchWorkspaceRequest(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    question: str = Field(default="", max_length=10000)

class ResearchItemRequest(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    source_url: str = Field(default="", max_length=2000)
    notes: str = Field(default="", max_length=20000)

class SettingsRequest(BaseModel):
    accessibility: dict = Field(default_factory=dict)
    privacy: dict = Field(default_factory=dict)

class OfflineEventRequest(BaseModel):
    client_event_id: str = Field(min_length=8, max_length=120)
    event_type: str = Field(min_length=1, max_length=80)
    entity_type: str | None = Field(default=None, max_length=80)
    entity_id: int | None = Field(default=None, gt=0)
    payload: dict = Field(default_factory=dict)

class OfflineSyncRequest(BaseModel):
    events: list[OfflineEventRequest] = Field(default_factory=list, max_length=100)

class GlobalSettingsRequest(BaseModel):
    accessibility: dict = Field(default_factory=dict)
    privacy: dict = Field(default_factory=dict)
    language: str = Field(default="en", min_length=2, max_length=20)
    timezone: str = Field(default="UTC", min_length=1, max_length=80)



class InstitutionCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    country_code: str = Field(default="", max_length=2)
    region_code: str = Field(default="", max_length=50)
    institution_type: str = Field(default="school", max_length=50)

class InstitutionMemberRequest(BaseModel):
    user_id: str = Field(min_length=3, max_length=50)
    role: str = Field(pattern=r"^(student|teacher|parent|content_creator|institution_admin)$")

class CredentialCreateRequest(BaseModel):
    certificate_id: int = Field(gt=0)
    credential_type: str = Field(default="achievement", min_length=2, max_length=50)

class IntegrationCreateRequest(BaseModel):
    standard: str = Field(min_length=2, max_length=80)
    display_name: str = Field(min_length=2, max_length=160)
    config: dict = Field(default_factory=dict)

class AIWorkflowRequest(BaseModel):
    workflow: str = Field(min_length=2, max_length=80)
    prompt: str = Field(min_length=1, max_length=12000)
    system: str = Field(default="", max_length=6000)
    asynchronous: bool = False

class GlobalSearchRequest(BaseModel):
    q: str = Field(min_length=2, max_length=200)
    language: str = Field(default="", max_length=20)
    limit: int = Field(default=20, ge=1, le=50)
    offset: int = Field(default=0, ge=0, le=10000)

class EmailAuthRequest(BaseModel):
    email: str = Field(min_length=5, max_length=320)
    name: str = Field(default="Learner", max_length=100)

class OTPStartRequest(BaseModel):
    email: str = Field(min_length=5, max_length=320)

class OTPVerifyRequest(BaseModel):
    email: str = Field(min_length=5, max_length=320)
    code: str = Field(min_length=4, max_length=10)
    name: str = Field(default="Learner", max_length=100)

class PremiumGrantRequest(BaseModel):
    email: str = Field(min_length=5, max_length=320)
    duration_days: int | None = Field(default=30, ge=1, le=36500)
    lifetime: bool = False
    reason: str = Field(default="admin_grant", max_length=200)

class RazorpayCreateOrderRequest(BaseModel):
    plan: str = Field(min_length=2, max_length=40)
    currency: str | None = Field(default=None, min_length=3, max_length=3)

class RazorpayVerifyRequest(BaseModel):
    plan: str = Field(min_length=2, max_length=40)
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    razorpay_order_id: str = Field(min_length=5, max_length=100)
    razorpay_payment_id: str = Field(min_length=5, max_length=100)
    razorpay_signature: str = Field(min_length=10, max_length=200)
