"""Dense Qdrant + persistent BM25 index bridge."""
from __future__ import annotations
from typing import Any
from services import rag_engine
from lyceum_ai_engine.retrieval.hybrid_search import INDEX

def ingest_chunks(chunks: list[dict[str, Any]]) -> dict[str, Any]:
    INDEX.upsert(chunks)
    dense_inserted=0
    for c in chunks:
        try:
            result=rag_engine.ingest(c["text"], title=c.get("title","Document"), source=c.get("source",c["id"]),
                subject=c.get("subject"), syllabus_id=c.get("syllabus_id"), metadata={k:v for k,v in c.items() if k not in {"text","id"}})
        except TypeError:
            result=rag_engine.ingest(c["text"], title=c.get("title","Document"), source=c.get("source",c["id"]), subject=c.get("subject"))
        dense_inserted += int(result.get("inserted",0))
    return {"indexed_chunks":len(chunks),"dense_inserted":dense_inserted,"sparse_index":str(INDEX.path)}

def search(query: str, *, limit: int=5, subject: str|None=None, syllabus_id: str|None=None) -> list[dict[str,Any]]:
    from lyceum_ai_engine.retrieval.hybrid_search import search as hybrid_search
    return hybrid_search(query, top_k=limit, retrieve_k=max(20,limit*4), subject=subject, syllabus_id=syllabus_id)["results"]


def ingest(text: str, *, title: str, source: str, subject: str | None = None) -> dict[str, Any]:
    """Backward-compatible single-document ingest used by older router imports."""
    from lyceum_ai_engine.ingestion.document_processor import Block
    from lyceum_ai_engine.ingestion.hierarchical_chunker import chunk_blocks, serialize_chunks
    chunks=chunk_blocks([Block("paragraph", text)], subject=subject, source_title=title)
    for c in chunks:
        c.metadata={**c.metadata,"source":source}
    return ingest_chunks(serialize_chunks(chunks))
