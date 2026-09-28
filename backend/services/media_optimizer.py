"""Optional media optimization boundary for images and audio uploads."""
from __future__ import annotations
import io, os, shutil, subprocess
from pathlib import Path

def optimize_image_webp(data: bytes, filename: str, quality: int = 82) -> tuple[bytes, str, str]:
    try:
        from PIL import Image
    except ImportError:
        raise RuntimeError("Pillow is required for WebP optimization")
    image = Image.open(io.BytesIO(data)).convert("RGB")
    out = io.BytesIO(); image.save(out, format="WEBP", quality=max(1, min(100, int(quality))), method=6)
    return out.getvalue(), Path(filename).with_suffix(".webp").name, "image/webp"

def optimize_audio_aac(data: bytes, filename: str, bitrate: str = "128k") -> tuple[bytes, str, str]:
    exe = shutil.which(os.getenv("FFMPEG_BIN", "ffmpeg"))
    if not exe: raise RuntimeError("ffmpeg is required for AAC optimization")
    tmp = Path(os.getenv("TMPDIR", "/tmp")) / f"lyceum_in_{os.getpid()}_{Path(filename).name}"
    out = tmp.with_suffix(".m4a")
    tmp.write_bytes(data)
    try:
        p = subprocess.run([exe, "-y", "-i", str(tmp), "-c:a", "aac", "-b:a", bitrate, str(out)], capture_output=True, timeout=300)
        if p.returncode != 0: raise RuntimeError("audio compression failed")
        return out.read_bytes(), out.name, "audio/mp4"
    finally:
        for p in (tmp, out):
            try: p.unlink()
            except FileNotFoundError: pass


def upload_directory_s3(root: str, bucket: str, prefix: str = "", region: str | None = None) -> list[str]:
    """Upload packaged media using boto3 when explicitly configured."""
    import mimetypes
    import os
    import boto3
    client = boto3.client("s3", region_name=region or os.getenv("AWS_REGION"))
    uploaded=[]
    root_path=__import__("pathlib").Path(root)
    for path in root_path.rglob("*"):
        if not path.is_file(): continue
        rel=path.relative_to(root_path).as_posix()
        key=f"{prefix.strip('/')}/{rel}".strip("/")
        extra={}
        ctype=mimetypes.guess_type(str(path))[0]
        if ctype: extra["ContentType"]=ctype
        client.upload_file(str(path), bucket, key, ExtraArgs=extra or None)
        uploaded.append(key)
    return uploaded
