# Lyceum Level 2 Release — 2026-09-05

Status: **implemented and regression-tested**.

## Added
- Layout-aware ingestion: Docling preferred, Unstructured `hi_res` fallback, pypdf fallback.
- Hierarchical semantic chunking with topic/subtopic/theorem/definition/example/formula/table/diagram types.
- Syllabus mapping metadata: syllabus_id, grade, subject, chapter, section, breadcrumbs, pages.
- Hybrid dense Qdrant + persistent BM25 retrieval with reciprocal-rank fusion.
- Local CrossEncoder reranking with configurable BGE reranker model; default is `BAAI/bge-reranker-large`.
- Optional local BGE-M3 embeddings through Sentence Transformers.
- Neo4j syllabus dependency graph plus offline JSON fallback.
- Strict syllabus scope guard and top-ranked curriculum context injection.
- Knowledge search/health/syllabus graph endpoints.
- Docker Compose optional Neo4j service wiring.

## Verification
- Full backend regression: **87 passed**.
- Level-2 + Level-1 AI targeted tests: **12 passed**.
- Python bytecode compilation passed for the Level-2 package and RAG engine.
- Docker Compose YAML parsed successfully.

## Accuracy policy
The system does not claim universal 100% document preservation or 98%+ retrieval precision without a labeled textbook benchmark. These remain measurable engineering targets.
