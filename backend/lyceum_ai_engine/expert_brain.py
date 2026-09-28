"""Level B Expert Brain: deterministic-first intent routing and tool orchestration.

The router is deliberately model-agnostic. It makes a fast local decision first,
then can optionally ask a small routing model for refinement. Specialized tools
never silently invent results: failures return a structured fallback decision.
"""
from __future__ import annotations
from dataclasses import asdict, dataclass, field
import base64, os, re, subprocess, tempfile, time
from typing import Any

@dataclass
class RouteDecision:
    route: str
    domain: str
    complexity: str
    model_role: str
    tools: list[str] = field(default_factory=list)
    confidence: float = 0.0
    reason: str = ""
    fallback: list[str] = field(default_factory=list)
    router_ms: float = 0.0
    router_backend: str = "deterministic"

    def to_dict(self): return asdict(self)

_CODE = re.compile(r"\b(python|javascript|typescript|java|c\+\+|cpp|code|bug|debug|error|exception|function|class|api|compile|compiler)\b", re.I)
_CALC = re.compile(r"\b(derivative|differentiate|integral|integrate|limit|calculus|solve equation|quadratic|matrix|logarithm|trigonometry|sin\(|cos\(|tan\()", re.I)
_MATH = re.compile(r"(?:\d+\s*[+\-*/^]\s*\d+|\bcalculate\b|\bwhat is\s+\d)", re.I)
_VISION = re.compile(r"\b(photo|image|picture|notebook|handwriting|screenshot|diagram photo|homework photo|look at this)\b", re.I)
_RAG = re.compile(r"\b(chapter|book|pdf|syllabus|textbook|lesson|notes|explain this chapter|according to)\b", re.I)
_DIAGRAM = re.compile(r"\b(make|draw|create|generate|show)\b.*\b(diagram|flowchart|mind ?map|graph|illustration|visual)\b|\bmermaid\b", re.I | re.S)
_PDF = re.compile(r"\b(make|create|generate|export|download)\b.*\b(pdf|study notes|notes document|worksheet)\b", re.I | re.S)
_LANG = re.compile(r"[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F\u0D00-\u0D7F]|(bhai|mujhe|samjha|kaise|kya|haan|nahi|tanglish|hinglish)\b", re.I)

class ExpertRouter:
    """Fast deterministic router with optional small-model refinement."""
    def classify(self, text: str, *, has_image: bool = False, has_document: bool = False) -> RouteDecision:
        start=time.perf_counter(); q=(text or "").strip(); low=q.lower()
        if has_image or _VISION.search(q):
            d=RouteDecision("vision", "multimodal", "high", "vision_model", ["vision_ocr", "verification"], .97, "Image evidence requires visual analysis.", ["main_model", "safe_explanation"])
        elif _PDF.search(q):
            d=RouteDecision("pdf_notes", "document", "medium", "fast_model", ["rag", "pdf_renderer"], .93, "The request asks for a study document/PDF.", ["markdown_notes"])
        elif _DIAGRAM.search(q):
            d=RouteDecision("diagram", "visual", "medium", "fast_model", ["mermaid", "image_generation"], .94, "The request asks for a visual/diagram.", ["text_explanation"])
        elif _CODE.search(q):
            lang="python" if "python" in low else ("java" if "java" in low else ("cpp" if "c++" in low or "cpp" in low else "javascript"))
            d=RouteDecision("coding", "programming", "high", "coding_model", ["code_sandbox", f"{lang}_runner"], .96, "Programming/debugging language detected.", ["main_model", "static_analysis"])
        elif _CALC.search(q):
            d=RouteDecision("advanced_math", "mathematics", "high", "reasoning_model", ["sympy", "verification"], .97, "Advanced/calculus mathematics detected.", ["main_model", "step_explanation"])
        elif _MATH.search(q):
            d=RouteDecision("simple_math", "mathematics", "low", "fast_model", ["calculator"], .92, "Simple arithmetic/general math detected.", ["main_model"])
        elif has_document or _RAG.search(q):
            d=RouteDecision("rag_tutor", "education", "medium", "fast_model", ["hybrid_rag", "tutor_engine"], .94, "Curriculum/document grounding is useful.", ["main_model"])
        else:
            d=RouteDecision("general", "general", "medium", "fast_model", [], .82, "No specialized trigger matched; use the normal conversation engine.", ["main_model"])
        if _LANG.search(q): d.tools.append("language_detector")
        d.router_ms=round((time.perf_counter()-start)*1000,3)
        return d

ROUTER=ExpertRouter()


def route(text: str, *, has_image=False, has_document=False) -> RouteDecision:
    decision=ROUTER.classify(text, has_image=has_image, has_document=has_document)
    # Optional SLM refinement. It is opt-in because a remote router cannot be
    # truthfully advertised as 5–10ms without measuring the deployed hardware.
    if os.getenv("AI_ROUTER_USE_SLM", "false").lower()=="true":
        try:
            from lyceum_ai_engine.models.llm_engine import engine
            prompt=("Classify the request into exactly one route: general, simple_math, advanced_math, coding, vision, "
                    "rag_tutor, diagram, pdf_notes. Return only the route name. Request: "+text[:2000])
            raw=engine.chat([],system="You are a tiny intent router. Output one route name only.",model=os.getenv("AI_ROUTER_MODEL") or os.getenv("OLLAMA_ROUTER_MODEL"),temperature=0,max_tokens=8).strip().lower()
            allowed={"general","simple_math","advanced_math","coding","vision","rag_tutor","diagram","pdf_notes"}
            if raw in allowed: decision.route=raw; decision.router_backend="deterministic+slm"; decision.reason += " SLM refinement accepted."; decision.confidence=max(decision.confidence,.9)
        except Exception: pass
    return decision


def model_for(decision: RouteDecision) -> str | None:
    env={"fast_model":"AI_FAST_MODEL","reasoning_model":"AI_REASONING_MODEL","coding_model":"AI_CODING_MODEL","vision_model":"OLLAMA_VISION_MODEL"}
    key=env.get(decision.model_role)
    if key and os.getenv(key): return os.getenv(key)
    return None


def fallback_for(decision: RouteDecision, error: Exception | str) -> dict[str,Any]:
    return {"ok":False,"route":decision.route,"fallback":decision.fallback,"error":str(error)[:500],"message":"The specialized tool was unavailable, so the main tutor can continue with a transparent explanation."}


def safe_math(expression: str) -> dict[str,Any]:
    try:
        import sympy as sp
        expr=sp.sympify(expression, evaluate=False)
        return {"ok":True,"value":str(sp.simplify(expr)),"engine":"sympy"}
    except Exception as exc: return {"ok":False,"error":str(exc)[:300],"engine":"sympy"}


def execute_code(code: str, language: str="python", timeout: int=5) -> dict[str,Any]:
    """Use the existing Python sandbox or an explicitly configured universal Docker image."""
    language=language.lower()
    if language=="python":
        from sandbox import run_python
        return run_python(code, timeout=min(max(timeout,1),5))
    if language not in {"javascript","java","cpp"}: return {"status":"unsupported","stderr":"Unsupported language."}
    if os.getenv("SANDBOX_RUNTIME","local").lower()!="docker": return {"status":"unavailable","stderr":"Non-Python languages require SANDBOX_RUNTIME=docker."}
    image=os.getenv("SANDBOX_IMAGE","lyceum-sandbox:latest")
    filenames={"javascript":"main.js","java":"Main.java","cpp":"main.cpp"}
    with tempfile.TemporaryDirectory() as d:
        name=filenames[language]; path=os.path.join(d,name); open(path,"w",encoding="utf-8").write(code)
        cmd=["docker","run","--rm","--network","none","--read-only","--cap-drop=ALL","--security-opt","no-new-privileges","--memory","256m","--cpus","0.5","--pids-limit","64","--tmpfs","/tmp:rw,noexec,nosuid,size=16m","--user","65534:65534","-v",f"{d}:/work:ro",image]
        try:
            p=subprocess.run(cmd,capture_output=True,text=True,timeout=min(timeout,8))
            return {"status":"ok" if p.returncode==0 else "error","stdout":p.stdout[:8000],"stderr":p.stderr[:4000]}
        except subprocess.TimeoutExpired:return {"status":"timeout","stdout":"","stderr":"Execution timed out."}


def make_mermaid(description: str) -> str:
    safe=re.sub(r"[\r\n]+"," ",description).strip()[:500]
    parts=[p.strip() for p in re.split(r"\s*(?:->|then|→)\s*",safe,flags=re.I) if p.strip()]
    if len(parts)<2: parts=["Concept","Explanation","Example","Check understanding"]
    _clean = re.compile(r"[\[\]{}]")
    nodes=[f'N{i}[{_clean.sub("", p)[:80]}]' for i, p in enumerate(parts)]
    edges=[f"N{i} --> N{i+1}" for i in range(len(nodes)-1)]
    return "flowchart TD\n    " + "\n    ".join(nodes+edges)


def generate_pdf(title: str, markdown: str, output_path: str) -> str:
    from reportlab.lib.pagesizes import A4
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib.enums import TA_LEFT
    from xml.sax.saxutils import escape
    styles=getSampleStyleSheet(); doc=SimpleDocTemplate(output_path,pagesize=A4,rightMargin=42,leftMargin=42,topMargin=42,bottomMargin=42)
    story=[Paragraph(escape(title)[:200],styles["Title"]),Spacer(1,12)]
    for line in markdown.splitlines():
        s=line.strip()
        if not s: story.append(Spacer(1,6)); continue
        if s.startswith("#"): story.append(Paragraph(escape(s.lstrip('#').strip()),styles["Heading2"]))
        else: story.append(Paragraph(escape(s),styles["BodyText"]))
    doc.build(story); return output_path


def generate_image(prompt: str, *, size: str = "1024x1024") -> dict[str,Any]:
    """Provider adapter for educational image generation. Never pretends generation succeeded without a provider."""
    key=os.getenv("OPENAI_API_KEY", "")
    if not key:
        return {"ok":False,"provider":"openai-images","error":"IMAGE_GENERATION_NOT_CONFIGURED","fallback":"mermaid_or_text"}
    import requests
    payload={"model":os.getenv("OPENAI_IMAGE_MODEL","gpt-image-1"),"prompt":prompt[:4000],"size":size}
    try:
        r=requests.post("https://api.openai.com/v1/images/generations",json=payload,headers={"Authorization":"Bearer "+key,"Content-Type":"application/json"},timeout=120)
        r.raise_for_status(); data=r.json(); item=(data.get("data") or [{}])[0]
        return {"ok":True,"provider":"openai-images","model":payload["model"],"url":item.get("url"),"b64_json":item.get("b64_json")}
    except Exception as exc:
        return {"ok":False,"provider":"openai-images","error":str(exc)[:500],"fallback":"mermaid_or_text"}


def route_capability_matrix() -> dict[str,dict[str,Any]]:
    return {
        "general":{"model_role":"fast_model","tools":[]},
        "simple_math":{"model_role":"fast_model","tools":["calculator"]},
        "advanced_math":{"model_role":"reasoning_model","tools":["sympy","verification"]},
        "coding":{"model_role":"coding_model","tools":["code_sandbox","static_analysis"]},
        "vision":{"model_role":"vision_model","tools":["vision_ocr","verification"]},
        "rag_tutor":{"model_role":"fast_model","tools":["hybrid_rag","tutor_engine"]},
        "diagram":{"model_role":"fast_model","tools":["mermaid","image_generation"]},
        "pdf_notes":{"model_role":"fast_model","tools":["rag","pdf_renderer"]},
    }


def math_preflight(question: str, decision: RouteDecision) -> dict[str, Any] | None:
    """Best-effort deterministic math preflight for common arithmetic/calculus prompts."""
    if decision.route not in {"simple_math", "advanced_math"}: return None
    q=question.strip()
    try:
        import sympy as sp
        if decision.route=="simple_math":
            m=re.search(r"(?:what is|calculate|equals?)\s*[:=]?\s*([0-9+\-*/().\s^]+)",q,re.I)
            expr=(m.group(1) if m else q).strip()
            if not re.fullmatch(r"[0-9+\-*/().\s^]+",expr): return None
            return {"tool":"sympy","operation":"simplify","expression":expr,"verified_result":str(sp.simplify(sp.sympify(expr.replace('^','**'),evaluate=False)))}
        md=re.search(r"(?:derivative|differentiate)\s+(?:of\s+)?(.+?)(?:\s+with respect to\s+([a-zA-Z]))?$",q,re.I)
        if md:
            expr=md.group(1).strip().rstrip("?.")
            var=sp.Symbol(md.group(2) or "x")
            return {"tool":"sympy","operation":"differentiate","expression":expr,"variable":str(var),"verified_result":str(sp.diff(sp.sympify(expr.replace('^','**')),var))}
        mi=re.search(r"(?:integral|integrate)\s+(?:of\s+)?(.+?)(?:\s+with respect to\s+([a-zA-Z]))?$",q,re.I)
        if mi:
            expr=mi.group(1).strip().rstrip("?.")
            var=sp.Symbol(mi.group(2) or "x")
            return {"tool":"sympy","operation":"integrate","expression":expr,"variable":str(var),"verified_result":str(sp.integrate(sp.sympify(expr.replace('^','**')),var))}
    except Exception as exc:
        return {"tool":"sympy","ok":False,"error":str(exc)[:300]}
    return None
