"""Deterministic HLS packaging pipeline.

Uses ffmpeg when installed; does not silently fake HLS output. This module is
safe to import on machines where media tooling is not installed.
"""
from __future__ import annotations
import json, os, shutil, subprocess
from dataclasses import dataclass
from pathlib import Path

@dataclass(frozen=True)
class HLSProfile:
    name: str
    width: int
    height: int
    video_bitrate: str
    audio_bitrate: str
    bandwidth: int

PROFILES = (
    HLSProfile("360p", 640, 360, "700k", "96k", 850000),
    HLSProfile("720p", 1280, 720, "2500k", "128k", 3000000),
    HLSProfile("1080p", 1920, 1080, "5000k", "160k", 6000000),
)

def ffmpeg_path() -> str | None:
    return shutil.which(os.getenv("FFMPEG_BIN", "ffmpeg"))

def ffprobe_path() -> str | None:
    return shutil.which(os.getenv("FFPROBE_BIN", "ffprobe"))

def probe(path: str) -> dict:
    exe = ffprobe_path()
    if not exe:
        raise RuntimeError("ffprobe is required for media validation")
    p = subprocess.run([exe, "-v", "error", "-show_format", "-show_streams", "-of", "json", path], capture_output=True, text=True, timeout=30)
    if p.returncode != 0:
        raise ValueError("Input media failed ffprobe validation")
    return json.loads(p.stdout or "{}")

def build_hls(input_path: str, output_dir: str, profiles: tuple[HLSProfile, ...] = PROFILES) -> dict:
    exe = ffmpeg_path()
    if not exe:
        raise RuntimeError("ffmpeg is not installed; HLS packaging cannot start")
    src = Path(input_path)
    out = Path(output_dir)
    out.mkdir(parents=True, exist_ok=True)
    probe_data = probe(str(src))
    video = [s for s in probe_data.get("streams", []) if s.get("codec_type") == "video"]
    audio = [s for s in probe_data.get("streams", []) if s.get("codec_type") == "audio"]
    if not video:
        raise ValueError("Input does not contain a video stream")
    variants = []
    for profile in profiles:
        variant_dir = out / profile.name
        variant_dir.mkdir(parents=True, exist_ok=True)
        playlist = variant_dir / "index.m3u8"
        cmd = [exe, "-y", "-i", str(src), "-map", "0:v:0"]
        if audio:
            cmd += ["-map", "0:a:0"]
        cmd += ["-vf", f"scale=w={profile.width}:h={profile.height}:force_original_aspect_ratio=decrease,pad={profile.width}:{profile.height}:(ow-iw)/2:(oh-ih)/2", "-c:v", "libx264", "-preset", os.getenv("HLS_PRESET", "veryfast"), "-b:v", profile.video_bitrate, "-maxrate", profile.video_bitrate, "-bufsize", "2M", "-g", "48", "-keyint_min", "48", "-sc_threshold", "0"]
        if audio:
            cmd += ["-c:a", "aac", "-b:a", profile.audio_bitrate, "-ac", "2"]
        else:
            cmd += ["-an"]
        cmd += ["-f", "hls", "-hls_time", "6", "-hls_playlist_type", "vod", "-hls_flags", "independent_segments", "-hls_segment_filename", str(variant_dir / "segment_%05d.ts"), str(playlist)]
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=int(os.getenv("HLS_JOB_TIMEOUT_SECONDS", "7200")))
        if result.returncode != 0:
            raise RuntimeError("ffmpeg HLS packaging failed")
        variants.append({"name": profile.name, "playlist": str(playlist.relative_to(out)), "bandwidth": profile.bandwidth})
    master = out / "master.m3u8"
    lines = ["#EXTM3U", "#EXT-X-VERSION:3"]
    for item in variants:
        lines += [f"#EXT-X-STREAM-INF:BANDWIDTH={item['bandwidth']},RESOLUTION={next(p for p in profiles if p.name==item['name']).width}x{next(p for p in profiles if p.name==item['name']).height}", item["playlist"]]
    master.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return {"master_playlist": str(master), "variants": variants, "probe": {"duration": (probe_data.get("format") or {}).get("duration"), "size": (probe_data.get("format") or {}).get("size")}}
