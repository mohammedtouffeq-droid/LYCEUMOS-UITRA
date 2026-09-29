# Lyceum AI — Level 2: Book + Syllabus Understanding

## Implemented architecture
**Ingestion:** Docling is the preferred local PDF parser; Unstructured `hi_res` is the second path; pypdf is the safe fallback. Structured output preserves headings, tables, diagram placeholders, and formula blocks before chunking. Docling supports Markdown/JSON export and hierarchy-aware document representation; Unstructured `hi_res` is specifically intended for layout-sensitive PDF element detection and table extraction.

**Chunking:** chunks are formed around topic/sub-topic hierarchy and semantic units such as theorem, definition, example, formula, table, and diagram. A bounded character split is used only after semantic grouping so retrieval units do not start as arbitrary 500-character slices.

**Hybrid retrieval:** Qdrant remains the dense retrieval layer. A persistent local BM25 implementation provides exact-term retrieval. Reciprocal-rank fusion combines dense and sparse candidates, then a local CrossEncoder reranker selects the final top 3–5 chunks. Sentence Transformers documents CrossEncoder rerankers as a common second stage after top-k retrieval and notes their higher ranking quality at the cost of latency.

**Embeddings:** Ollama embeddings remain the no-key default; `AI_EMBED_BACKEND=sentence_transformers` or `bge-m3` activates local `BAAI/bge-m3` embeddings through Sentence Transformers.

**Knowledge graph:** optional Neo4j stores syllabus nodes and prerequisite relationships. A JSON graph fallback keeps local development usable without Neo4j. Neo4j's Python driver supports `execute_query()` with an explicitly targeted database, which this adapter follows.

**Scope + context:** a deterministic scope guard rejects queries that cannot be grounded in certified Lyceum syllabus evidence when `AI_SYLLABUS_SCOPE_REQUIRED=true`. The tutor injects the reranked evidence into the existing Socratic system prompt as untrusted factual context.

## Endpoints
- `POST /api/ai-tutor/knowledge/ingest`
- `GET /api/ai-tutor/knowledge/hybrid-search`
- `POST /api/ai-tutor/knowledge/syllabus/node`
- `GET /api/ai-tutor/knowledge/syllabus/{node_id}/prerequisites`
- `GET /api/ai-tutor/knowledge/health`

## Syllabus metadata on every chunk
`syllabus_id`, `grade`, `subject`, `chapter`, `section`, `breadcrumbs`, `page_start`, `page_end`, source title, parser metadata, and semantic chunk kind.

## Local AI stack
No Cohere/OpenAI API key is required for this Level-2 architecture. Local Qdrant + Ollama + optional Neo4j + optional Sentence Transformers provide the retrieval stack. The heavy optional packages remain separated in `backend/requirements-ai.txt` so the normal API image stays lightweight.

## Accuracy note
The requested "100% intact" parsing and "98%+" retrieval precision are engineering targets, not honest universal guarantees. Real textbook scans, formulas, diagrams, and curriculum variants must be benchmarked with labeled evaluation sets before such numbers can be claimed.
