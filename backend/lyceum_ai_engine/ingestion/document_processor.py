"""Layout-aware local document processor: Docling -> Unstructured -> pypdf."""
from __future__ import annotations
from dataclasses import dataclass, asdict
from io import BytesIO
from pathlib import Path
from typing import Any
import re, tempfile

@dataclass
class Block:
    kind: str
    text: str
    page: int | None = None
    heading_level: int | None = None
    latex: str | None = None
    table_html: str | None = None
    metadata: dict[str, Any] | None = None

@dataclass
class ProcessedDocument:
    filename: str
    markdown: str
    blocks: list[Block]
    parser: str
    warnings: list[str]

def _norm(text: str) -> str:
    return text.replace("−", "-").replace("×", r"\times ").replace("÷", r"\div ").strip()

def _docling(data: bytes, filename: str) -> ProcessedDocument:
    from docling.datamodel.base_models import DocumentStream
    from docling.document_converter import DocumentConverter
    stream = DocumentStream(name=filename, stream=BytesIO(data))
    doc = DocumentConverter().convert(stream).document
    md = doc.export_to_markdown(traverse_pictures=True, enable_chart_tables=True)
    blocks: list[Block] = []
    for line in md.splitlines():
        s = line.strip()
        if not s:
            continue
        m = re.match(r"^(#{1,6})\s+(.+)$", s)
        if m:
            blocks.append(Block("heading", m.group(2).strip(), heading_level=len(m.group(1))))
        elif s.startswith("|"):
            blocks.append(Block("table", s))
        elif s.startswith("<!--") and "image" in s.lower():
            blocks.append(Block("diagram", s))
        elif s.startswith("$$") or "\\(" in s or "\\[" in s:
            blocks.append(Block("math", s, latex=s))
        else:
            blocks.append(Block("paragraph", _norm(s)))
    return ProcessedDocument(filename, md, blocks, "docling", [])

def _unstructured(data: bytes, filename: str) -> ProcessedDocument:
    from unstructured.partition.pdf import partition_pdf
    with tempfile.TemporaryDirectory() as td:
        path = Path(td) / filename
        path.write_bytes(data)
        elements = partition_pdf(filename=str(path), strategy="hi_res", extract_images_in_pdf=True,
                                 extract_image_block_types=["Image", "Table"])
        blocks: list[Block] = []; md: list[str] = []; page = None
        for el in elements:
            meta = getattr(el, "metadata", None)
            page = getattr(meta, "page_number", None) or page
            cat = getattr(el, "category", "Text")
            text = (getattr(el, "text", "") or "").strip()
            if cat in {"Title", "Header"}:
                kind, level = "heading", 1
            elif cat == "Table":
                kind, level = "table", None
            elif cat in {"Image", "FigureCaption"}:
                kind, level = "diagram", None
            elif cat in {"Formula"}:
                kind, level = "math", None
            else:
                kind, level = "paragraph", None
            html = getattr(meta, "text_as_html", None) if cat == "Table" else None
            blocks.append(Block(kind, text, page, level, latex=text if kind == "math" else None,
                                table_html=html, metadata={"category": cat}))
            if kind == "table" and html:
                md.append(html)
            elif kind == "diagram":
                md.append(f"<!-- diagram: {text} -->")
            elif text:
                md.append(f"# {text}" if kind == "heading" else text)
        return ProcessedDocument(filename, "\n\n".join(md), blocks, "unstructured-hi_res", [])

def _pypdf(data: bytes, filename: str) -> ProcessedDocument:
    from pypdf import PdfReader
    reader = PdfReader(BytesIO(data)); blocks=[]; md=[]
    for pno, page in enumerate(reader.pages, 1):
        text=(page.extract_text() or "").strip()
        for para in re.split(r"\n{2,}", text):
            para=" ".join(para.split()).strip()
            if para:
                blocks.append(Block("paragraph", _norm(para), pno)); md.append(para)
    return ProcessedDocument(filename, "\n\n".join(md), blocks, "pypdf-fallback", ["Advanced layout parser unavailable; pypdf fallback used."])

def process_document(data: bytes, filename: str) -> ProcessedDocument:
    suffix=Path(filename or "").suffix.lower()
    if suffix in {".txt", ".md", ".markdown"}:
        text=data.decode("utf-8", errors="replace").strip(); blocks=[]
        for line in text.splitlines():
            s=line.strip()
            if not s: continue
            m=re.match(r"^(#{1,6})\s+(.+)$", s)
            blocks.append(Block("heading" if m else "paragraph", m.group(2) if m else s, heading_level=len(m.group(1)) if m else None))
        return ProcessedDocument(filename, text, blocks, "plain-text", [])
    if suffix != ".pdf":
        raise ValueError("Supported knowledge files: PDF, Markdown, TXT.")
    errors=[]
    try: return _docling(data, filename)
    except Exception as e: errors.append(f"Docling failed: {e!s}"[:220])
    try:
        out=_unstructured(data,filename); out.warnings=errors+out.warnings; return out
    except Exception as e: errors.append(f"Unstructured failed: {e!s}"[:220])
    out=_pypdf(data,filename); out.warnings=errors+out.warnings; return out

def to_dict(doc: ProcessedDocument) -> dict[str,Any]:
    return {"filename":doc.filename,"markdown":doc.markdown,"parser":doc.parser,"warnings":doc.warnings,
            "blocks":[asdict(b) for b in doc.blocks]}
