from __future__ import annotations
from dataclasses import dataclass, asdict
import re
import time

@dataclass(frozen=True)
class VisualRoute:
    route: str
    tool: str
    confidence: float
    reason: str
    generation_suppressed: bool
    output_format: str
    router_ms: float = 0.0

    def to_dict(self):
        return asdict(self)

_ANALYZE = re.compile(r"\b(analy[sz]e|look at|check|read|ocr|extract|mistake|error|wrong|what is wrong|homework|notebook|handwriting|solve this|inspect)\b", re.I)
_GENERATE = re.compile(r"\b(generate|create|make|draw|design|illustrate|render|visuali[sz]e|show me)\b", re.I)
_IMAGE = re.compile(r"\b(image|picture|illustration|art|realistic|3d|poster|photo)\b", re.I)
_DIAGRAM = re.compile(r"\b(diagram|flowchart|mind ?map|labelled|labeled|structure|vectors?|cycle|process|graph)\b", re.I)
_EDIT = re.compile(r"\b(edit|modify|change|inpaint|remove|replace|make .* bigger|make .* smaller)\b", re.I)
_CODE_VIS = re.compile(r"\b(image[- ]to[- ]code|screenshot.*code|ui.*from.*image|code.*from.*screenshot)\b", re.I)


def decide_visual_route(text: str, *, has_image: bool = False) -> VisualRoute:
    start = time.perf_counter()
    q = (text or "").strip()
    if has_image or _ANALYZE.search(q):
        if _EDIT.search(q) and has_image:
            route, tool, reason, fmt = "image_edit", "vision_then_inpaint", "Existing image plus edit language detected.", "image"
        elif _CODE_VIS.search(q):
            route, tool, reason, fmt = "image_to_code", "vision_to_code", "Screenshot-to-code intent detected.", "code"
        elif _ANALYZE.search(q):
            route, tool, reason, fmt = "vision", "vision_ocr_verifier", "The request asks the system to inspect visual evidence.", "analysis"
        else:
            route, tool, reason, fmt = "vision", "vision_ocr_verifier", "An image was supplied; analyze it rather than generating another image.", "analysis"
        return VisualRoute(route, tool, .98, reason, True, fmt, round((time.perf_counter()-start)*1000, 3))
    if _GENERATE.search(q):
        if _DIAGRAM.search(q) and not _IMAGE.search(q):
            route, tool, reason, fmt = "diagram_svg", "svg_renderer", "A structural/labelled diagram is better represented as editable SVG first.", "svg"
        elif _EDIT.search(q):
            route, tool, reason, fmt = "image_edit", "generation_provider", "Image-editing intent detected.", "image"
        else:
            route, tool, reason, fmt = "image_generation", "generation_provider", "Explicit visual generation request detected.", "image"
        return VisualRoute(route, tool, .96, reason, False, fmt, round((time.perf_counter()-start)*1000, 3))
    # Critical guard: conversational text never triggers image generation by default.
    return VisualRoute("none", "main_tutor", .99, "No explicit/high-value visual intent detected; suppress image generation.", True, "text", round((time.perf_counter()-start)*1000, 3))
