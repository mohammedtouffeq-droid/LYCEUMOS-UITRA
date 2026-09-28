"""Global CDN video/media delivery.

Generates short-lived signed URLs so lesson videos and other media are served
from a CDN edge (CloudFront) instead of the API process, instead of the app
never touching cloud storage at all.

Two delivery modes, tried in order, each optional via env config so this
degrades cleanly on a deployment that hasn't set up cloud infra yet:

1. CloudFront signed URL  (fastest, edge-cached, preferred for production)
   Requires: CDN_DOMAIN, CLOUDFRONT_KEY_PAIR_ID, CLOUDFRONT_PRIVATE_KEY (PEM)
2. S3 presigned URL        (works with just an S3 bucket + IAM credentials)
   Requires: MEDIA_S3_BUCKET (+ standard AWS credential env vars/role)

If neither is configured, the endpoint returns 503 with a clear message
instead of silently returning a broken or unsigned URL.
"""
from datetime import datetime, timedelta, timezone
import os

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from deps import get_current_user

router = APIRouter(prefix="/api/media", tags=["media-cdn"])

CDN_DOMAIN = os.getenv("CDN_DOMAIN", "")
CLOUDFRONT_KEY_PAIR_ID = os.getenv("CLOUDFRONT_KEY_PAIR_ID", "")
CLOUDFRONT_PRIVATE_KEY = os.getenv("CLOUDFRONT_PRIVATE_KEY", "")
MEDIA_S3_BUCKET = os.getenv("MEDIA_S3_BUCKET", "")
MEDIA_S3_REGION = os.getenv("MEDIA_S3_REGION", "us-east-1")
SIGNED_URL_TTL_SECONDS = int(os.getenv("MEDIA_SIGNED_URL_TTL_SECONDS", "900"))
# Only keys under these prefixes may ever be signed, so a client can't request
# an arbitrary object (e.g. another tenant's file or a backup) via this endpoint.
ALLOWED_KEY_PREFIXES = tuple(
    p.strip().strip("/") for p in os.getenv("MEDIA_ALLOWED_PREFIXES", "lessons/,courses/,media/").split(",") if p.strip()
)


class SignedUrlRequest(BaseModel):
    key: str = Field(min_length=1, max_length=512, description="Object key/path within the media bucket, e.g. 'lessons/algebra-1/intro.mp4'")


def _validate_key(key: str) -> str:
    key = key.strip().lstrip("/")
    if not key or ".." in key:
        raise HTTPException(400, "Invalid media key.")
    if ALLOWED_KEY_PREFIXES and not key.startswith(ALLOWED_KEY_PREFIXES):
        raise HTTPException(403, "This media path is not servable via CDN.")
    return key


def _sign_cloudfront(key: str, expires_at: datetime) -> str | None:
    if not (CDN_DOMAIN and CLOUDFRONT_KEY_PAIR_ID and CLOUDFRONT_PRIVATE_KEY):
        return None
    try:
        from botocore.signers import CloudFrontSigner
        from cryptography.hazmat.primitives import hashes
        from cryptography.hazmat.primitives.asymmetric import padding
        from cryptography.hazmat.primitives.serialization import load_pem_private_key
    except ImportError:
        return None

    private_key = load_pem_private_key(CLOUDFRONT_PRIVATE_KEY.encode(), password=None)

    def _rsa_signer(message: bytes) -> bytes:
        return private_key.sign(message, padding.PKCS1v15(), hashes.SHA1())

    signer = CloudFrontSigner(CLOUDFRONT_KEY_PAIR_ID, _rsa_signer)
    url = f"https://{CDN_DOMAIN}/{key}"
    return signer.generate_presigned_url(url, date_less_than=expires_at)


def _sign_s3(key: str, expires_in: int) -> str | None:
    if not MEDIA_S3_BUCKET:
        return None
    try:
        import boto3
    except ImportError:
        return None
    client = boto3.client("s3", region_name=MEDIA_S3_REGION)
    return client.generate_presigned_url(
        "get_object",
        Params={"Bucket": MEDIA_S3_BUCKET, "Key": key},
        ExpiresIn=expires_in,
    )


@router.post("/signed-url")
def signed_url(payload: SignedUrlRequest, user=Depends(get_current_user)):
    key = _validate_key(payload.key)
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=SIGNED_URL_TTL_SECONDS)

    url = _sign_cloudfront(key, expires_at)
    source = "cloudfront"
    if not url:
        url = _sign_s3(key, SIGNED_URL_TTL_SECONDS)
        source = "s3"
    if not url:
        raise HTTPException(
            503,
            "Media/CDN delivery is not configured on this deployment yet. "
            "Set CDN_DOMAIN + CLOUDFRONT_KEY_PAIR_ID + CLOUDFRONT_PRIVATE_KEY for CloudFront, "
            "or MEDIA_S3_BUCKET (+ AWS credentials) for direct S3 delivery.",
        )
    return {
        "url": url,
        "source": source,
        "key": key,
        "expires_at": expires_at.isoformat(),
    }


@router.get("/config-status")
def config_status(user=Depends(get_current_user)):
    """Lets the frontend/ops check which delivery mode (if any) is live, without exposing secrets."""
    return {
        "cloudfront_configured": bool(CDN_DOMAIN and CLOUDFRONT_KEY_PAIR_ID and CLOUDFRONT_PRIVATE_KEY),
        "s3_configured": bool(MEDIA_S3_BUCKET),
        "allowed_prefixes": list(ALLOWED_KEY_PREFIXES),
        "ttl_seconds": SIGNED_URL_TTL_SECONDS,
    }
