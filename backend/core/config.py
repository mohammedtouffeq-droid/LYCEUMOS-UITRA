"""Centralized, environment-driven configuration for global deployments."""
from dataclasses import dataclass
import os


def _csv(name: str, default: str = ""):
    return [x.strip() for x in os.getenv(name, default).split(",") if x.strip()]

@dataclass(frozen=True)
class Settings:
    app_name: str = os.getenv("APP_NAME", "Lyceum")
    app_version: str = os.getenv("APP_VERSION", "23.0.0")
    environment: str = os.getenv("ENVIRONMENT", "development").lower()
    allowed_origins: tuple = tuple(_csv("ALLOWED_ORIGINS", "http://127.0.0.1:5500,http://localhost:5500,http://127.0.0.1:8000,http://localhost:8000"))
    default_language: str = os.getenv("DEFAULT_LANGUAGE", "en")
    default_timezone: str = os.getenv("DEFAULT_TIMEZONE", "UTC")
    default_currency: str = os.getenv("DEFAULT_CURRENCY", "USD")
    login_limit: int = int(os.getenv("LOGIN_RATE_LIMIT", "10"))
    signup_limit: int = int(os.getenv("SIGNUP_RATE_LIMIT", "5"))
    rate_window_seconds: int = int(os.getenv("AUTH_RATE_WINDOW_SECONDS", "900"))
    redis_url: str = os.getenv("REDIS_URL", "")
    require_redis: bool = os.getenv("REQUIRE_REDIS", "0").lower() in {"1", "true", "yes"}
    trusted_proxy_cidrs: tuple = tuple(_csv("TRUSTED_PROXY_CIDRS", ""))
    auth_revoke_redis_required: bool = os.getenv("AUTH_REVOKE_REDIS_REQUIRED", "1").lower() in {"1", "true", "yes"}

    @property
    def production(self) -> bool:
        return self.environment in {"production", "prod"}

    def validate(self, jwt_secret: str = "") -> list[str]:
        errors = []
        if self.production and (not jwt_secret or jwt_secret == "dev-secret-change-this-before-deploy" or len(jwt_secret) < 32):
            errors.append("JWT_SECRET must be a strong 32+ character secret in production")
        if self.production and os.getenv("RAZORPAY_KEY_SECRET", "") in {"", "dev-secret", "change-me"}:
            # Payment credentials are required only when Razorpay is enabled;
            # avoid forcing them on deployments that use another provider.
            if os.getenv("PAYMENT_PROVIDER", "").lower() == "razorpay":
                errors.append("RAZORPAY_KEY_SECRET must be configured for Razorpay production payments")
        if "*" in self.allowed_origins and self.production:
            errors.append("Wildcard CORS origins are not allowed in production")
        if self.production and (self.require_redis or not self.redis_url):
            if not self.redis_url:
                errors.append("REDIS_URL is required for production distributed rate limiting and background jobs")
        if self.production and self.auth_revoke_redis_required and not self.redis_url:
            errors.append("REDIS_URL is required for production token revocation/session invalidation")
        if self.login_limit < 1 or self.signup_limit < 1:
            errors.append("Rate limits must be positive")
        return errors

settings = Settings()
