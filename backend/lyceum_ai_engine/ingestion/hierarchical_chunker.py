"""Hierarchy-aware chunks: Topic/Subtopic/Theorem/Example/Table/Formula."""
from __future__ import annotations
from dataclasses import dataclass, asdict
from typing import Any
import re, hashlib
from .document_processor import Block

@dataclass
class Chunk:
    id: str; text: str; title: str; topic: str|None; subtopic: str|None; kind: str
    page_start: int|None; page_end: int|None; syllabus_id: str|None; subject: str|None
    grade: str|None; chapter: str|None; section: str|None; breadcrumbs: list[str]
    metadata: dict[str,Any]

def _kind(block: Block) -> str:
    low=block.text.lower()
    if block.kind=="math": return "formula"
    if block.kind=="table": return "table"
    if block.kind=="diagram": return "diagram"
    if "theorem" in low or "lemma" in low or "proof" in low: return "theorem"
    if "definition" in low: return "definition"
    if "example" in low: return "example"
    return block.kind

def chunk_blocks(blocks:list[Block], *, syllabus_id=None, subject=None, grade=None,
                 chapter=None, section=None, source_title="Document", max_chars=1800):
    chunks=[]; stack=[]; buf=[]; buf_kind="paragraph"; start_page=end_page=None
    def flush():
        nonlocal buf,buf_kind,start_page,end_page
        if not buf: return
        text="\n\n".join(buf).strip(); parts=[]
        while len(text)>max_chars:
            cut=text.rfind(" ",0,max_chars); cut=max(1,cut); parts.append(text[:cut].strip()); text=text[cut:].strip()
        if text: parts.append(text)
        for part in parts:
            title=stack[-1] if stack else source_title
            topic=stack[-2] if len(stack)>=2 else (stack[-1] if stack else None)
            subtopic=stack[-1] if stack else None
            seed=f"{syllabus_id}|{title}|{start_page}|{part[:200]}".encode()
            cid=hashlib.sha256(seed).hexdigest()[:24]
            chunks.append(Chunk(cid,part,title,topic,subtopic,buf_kind,start_page,end_page,syllabus_id,subject,grade,chapter,section,list(stack),{"source_title":source_title}))
        buf=[];buf_kind="paragraph";start_page=end_page=None
    for b in blocks:
        if b.kind=="heading":
            flush(); lvl=b.heading_level or 1; stack=stack[:lvl-1]+[b.text.strip()]; continue
        if b.kind in {"table","diagram","math"} and buf: flush()
        if b.kind in {"table","diagram","math"}: buf_kind=_kind(b)
        elif not buf: buf_kind=_kind(b)
        if b.page: start_page=start_page or b.page; end_page=b.page
        text=b.text or ""
        if b.table_html: text += "\n"+b.table_html
        if text: buf.append(text)
        if _kind(b) in {"theorem","example","definition"} and len(buf)>=2: flush()
    flush(); return chunks

def serialize_chunks(chunks:list[Chunk])->list[dict[str,Any]]: return [asdict(c) for c in chunks]
