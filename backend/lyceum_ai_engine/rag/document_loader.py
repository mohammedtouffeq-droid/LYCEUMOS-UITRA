"""Educational document extraction for PDF/TXT/Markdown ingestion."""
from __future__ import annotations
from io import BytesIO
from pathlib import Path


def extract_text(data: bytes, filename: str) -> str:
    suffix = Path(filename or "document.txt").suffix.lower()
    if suffix == ".pdf":
        try:
            from pypdf import PdfReader
            reader = PdfReader(BytesIO(data))
            return "\n".join((page.extract_text() or "") for page in reader.pages).strip()
        except Exception as exc:
            raise ValueError(f"Could not read PDF: {exc}") from exc
    if suffix in {".txt", ".md", ".markdown"}:
        return data.decode("utf-8", errors="replace").strip()
    raise ValueError("Supported knowledge files: PDF, TXT, Markdown.")
