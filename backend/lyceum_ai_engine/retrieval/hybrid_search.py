"""Hybrid retrieval: dense Qdrant + persistent BM25 + optional local CrossEncoder rerank."""
from __future__ import annotations
from pathlib import Path
import json, math, os, re, threading

TOK=re.compile(r"[A-Za-z0-9_]+|[^\W_]+", re.UNICODE)
def tokens(s): return [x.lower() for x in TOK.findall(s or "")]

class HybridIndex:
    def __init__(self):
        p=Path(os.getenv("AI_HYBRID_INDEX_PATH","backend/.data/lyceum_hybrid_chunks.jsonl"));
        self.path=p if p.is_absolute() else Path(__file__).resolve().parents[3]/p
        self.docs={};self.lock=threading.RLock();self._load()
    def _load(self):
        try:
            for line in self.path.read_text(encoding="utf-8").splitlines():
                if line.strip():
                    d=json.loads(line);self.docs[d["id"]]=d
        except FileNotFoundError: pass
    def upsert(self,docs):
        with self.lock:
            for d in docs:self.docs[d["id"]]=d
            self.path.parent.mkdir(parents=True,exist_ok=True)
            self.path.write_text("\n".join(json.dumps(x,ensure_ascii=False) for x in self.docs.values())+"\n",encoding="utf-8")
    def all(self): return list(self.docs.values())
INDEX=HybridIndex()

def bm25_scores(query,docs):
    q=set(tokens(query)); n=len(docs)
    if not q or not n:return []
    tok=[tokens(d.get("text") or d.get("chunk")) for d in docs];avg=sum(len(x) for x in tok)/n;k1=1.5;b=.75
    df={t:sum(t in x for x in tok) for t in q};out=[]
    for d,ts in zip(docs,tok):
        score=0.0; counts={t:ts.count(t) for t in q}
        for t,tf in counts.items():
            if not tf:continue
            idf=math.log(1+(n-df[t]+.5)/(df[t]+.5));den=tf+k1*(1-b+b*len(ts)/max(avg,1e-9))
            score += idf*tf*(k1+1)/den
        if score>0:out.append((d,score))
    return sorted(out,key=lambda x:x[1],reverse=True)

def _dense(query,limit,subject,syllabus_id):
    try:
        from services import rag_engine
        try:return rag_engine.search(query,limit=limit,subject=subject,syllabus_id=syllabus_id)
        except TypeError:return rag_engine.search(query,limit=limit,subject=subject)
    except Exception:return []

class Reranker:
    def __init__(self):self.model=None;self.lock=threading.Lock()
    def _load(self):
        if self.model is not None:return self.model
        with self.lock:
            if self.model is not None:return self.model
            try:
                from sentence_transformers import CrossEncoder
                self.model=CrossEncoder(os.getenv("AI_RERANKER_MODEL","BAAI/bge-reranker-large"),device=os.getenv("AI_RERANKER_DEVICE") or None,max_length=512)
            except Exception:self.model=False
        return self.model
    def rank(self,q,candidates,k):
        m=self._load()
        if not m:return candidates[:k]
        try:scores=m.predict([(q,c.get("text") or c.get("chunk") or "") for c in candidates],show_progress_bar=False)
        except TypeError:scores=m.predict([(q,c.get("text") or c.get("chunk") or "") for c in candidates])
        out=[]
        for c,s in zip(candidates,scores):x=dict(c);x["rerank_score"]=float(s);out.append(x)
        return sorted(out,key=lambda x:x["rerank_score"],reverse=True)[:k]
RERANKER=Reranker()

def search(query,*,top_k=5,retrieve_k=20,subject=None,syllabus_id=None):
    dense=_dense(query,retrieve_k,subject,syllabus_id); docs=INDEX.all()
    if subject:docs=[d for d in docs if not d.get("subject") or d.get("subject")==subject]
    if syllabus_id:docs=[d for d in docs if not d.get("syllabus_id") or d.get("syllabus_id")==syllabus_id]
    sparse=bm25_scores(query,docs)[:retrieve_k]; merged={}
    for i,d in enumerate(dense):
        k=str(d.get("id") or d.get("chunk_id") or f"dense:{d.get('source')}:{d.get('index')}:{i}");merged[k]={**d,"dense_score":float(d.get("score",0)),"retrieval_source":"dense"}
    for i,(d,sc) in enumerate(sparse):
        k=str(d["id"])
        if k in merged:merged[k]["sparse_score"]=sc;merged[k]["retrieval_source"]="hybrid"
        else:merged[k]={**d,"sparse_score":sc,"retrieval_source":"sparse"}
    cand=list(merged.values());dr={str(d.get("id") or d.get("chunk_id") or f"dense:{d.get('source')}:{d.get('index')}:{i}"):i+1 for i,d in enumerate(dense)};sr={str(d["id"]):i+1 for i,(d,_) in enumerate(sparse)}
    for d in cand:
        k=str(d.get("id") or "");d["rrf_score"]=(1/(60+dr[k]) if k in dr else 0)+(1/(60+sr[k]) if k in sr else 0)
    cand=sorted(cand,key=lambda x:x.get("rrf_score",0),reverse=True)[:retrieve_k]
    ranked=RERANKER.rank(query,cand,top_k)
    return {"query":query,"retrieved":len(cand),"results":ranked,"hybrid":True,"reranker":bool(RERANKER.model)}
