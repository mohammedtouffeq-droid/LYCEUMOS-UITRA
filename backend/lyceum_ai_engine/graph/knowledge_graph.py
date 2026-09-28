"""Neo4j syllabus dependency graph with JSON fallback for offline development."""
from __future__ import annotations
from pathlib import Path
import json,os,threading
class SyllabusGraph:
    def __init__(self):
        p=Path(os.getenv("AI_GRAPH_FALLBACK_PATH","backend/.data/syllabus_graph.json"));self.path=p if p.is_absolute() else Path(__file__).resolve().parents[3]/p
        self.data={"nodes":{},"edges":[]};self.lock=threading.RLock();self._load();self.driver=None
        try:
            from neo4j import GraphDatabase
            uri=os.getenv("NEO4J_URI","");pw=os.getenv("NEO4J_PASSWORD","")
            if uri and pw:self.driver=GraphDatabase.driver(uri,auth=(os.getenv("NEO4J_USERNAME","neo4j"),pw))
        except Exception:pass
    def _load(self):
        try:self.data=json.loads(self.path.read_text())
        except FileNotFoundError:pass
    def _persist(self):
        self.path.parent.mkdir(parents=True,exist_ok=True);self.path.write_text(json.dumps(self.data,ensure_ascii=False,indent=2),encoding="utf-8")
    def upsert_node(self,node_id,kind,name,**props):
        node={"id":node_id,"kind":kind,"name":name,**props}
        with self.lock:self.data["nodes"][node_id]=node;self._persist()
        if self.driver:
            try:self.driver.execute_query("MERGE (n:SyllabusNode {id:$id}) SET n.kind=$kind,n.name=$name,n += $props",id=node_id,kind=kind,name=name,props=props,database_=os.getenv("NEO4J_DATABASE","neo4j"))
            except Exception:pass
        return node
    def add_edge(self,src,rel,dst):
        e={"src":src,"rel":rel,"dst":dst}
        with self.lock:
            if e not in self.data["edges"]:self.data["edges"].append(e);self._persist()
        if self.driver:
            try:self.driver.execute_query("MATCH (a:SyllabusNode {id:$src}),(b:SyllabusNode {id:$dst}) MERGE (a)-[:DEPENDS_ON {type:$rel}]->(b)",src=src,dst=dst,rel=rel,database_=os.getenv("NEO4J_DATABASE","neo4j"))
            except Exception:pass
    def prerequisites(self,node_id,depth=3):
        if self.driver:
            try:
                q="MATCH (n:SyllabusNode {id:$id})-[:DEPENDS_ON*1..5]->(p:SyllabusNode) RETURN p.id AS id,p.name AS name,p.kind AS kind"
                rec,_,_=self.driver.execute_query(q,id=node_id,database_=os.getenv("NEO4J_DATABASE","neo4j"));return [r.data() for r in rec]
            except Exception:pass
        found=[];seen=set();front=[node_id]
        for _ in range(max(1,min(depth,6))):
            nxt=[]
            for cur in front:
                for e in self.data["edges"]:
                    if e["src"]==cur and e["rel"] in {"PREREQUISITE","DEPENDS_ON"} and e["dst"] not in seen:
                        seen.add(e["dst"]);n=self.data["nodes"].get(e["dst"])
                        if n:found.append(n);nxt.append(e["dst"])
            front=nxt
        return found
    def health(self):return {"neo4j":bool(self.driver),"nodes":len(self.data["nodes"]),"edges":len(self.data["edges"])}
GRAPH=SyllabusGraph()
