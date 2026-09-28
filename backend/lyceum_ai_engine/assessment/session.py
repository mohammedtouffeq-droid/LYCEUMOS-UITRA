"""Assessment helpers: active recall, Feynman checks, edge cases and session synthesis."""
from __future__ import annotations
from dataclasses import dataclass
from datetime import datetime, timezone

@dataclass
class SessionSummary:
    takeaways:list[str]
    homework:list[dict]
    spaced_repetition:list[dict]
    next_micro_concept:str

def make_active_recall(topic:str, difficulty:float=0.5)->dict:
    return {"type":"active_recall","time_limit_seconds":60,"prompt":f"Without looking back, explain the key rule behind {topic} in 2-3 sentences.","difficulty":round(difficulty,2)}

def make_feynman(topic:str)->dict:
    return {"type":"feynman","instruction":f"Explain {topic} like you are teaching it to a 10-year-old. Include one simple example and say where the idea could fail."}

def make_edge_case(topic:str)->dict:
    return {"type":"edge_case","prompt":f"What is one edge case where the usual rule for {topic} needs an extra condition? Explain why."}

def make_dual_analogy(topic:str)->dict:
    return {"real_world":f"Imagine a real-world process that behaves like {topic}; identify the matching parts.","technical":f"Now map {topic} to a programming/system analogy and identify the matching parts."}

def synthesize(topic:str, transcript:list[dict], mastery:float, recent_topics:list[str])->SessionSummary:
    user_turns=[m.get("content","") for m in transcript if m.get("role")=="user"]
    assistant_turns=[m.get("content","") for m in transcript if m.get("role")=="assistant"]
    takeaways=[]
    if topic: takeaways.append(f"Core micro-concept: {topic}")
    if user_turns: takeaways.append("You practiced retrieval rather than only reading an explanation.")
    if assistant_turns: takeaways.append("Tutor responses were constrained to guided, curriculum-grounded teaching.")
    takeaways.append(f"Current mastery estimate: {mastery:.0%} (an estimate, not a grade).")
    takeaways.append("Next session should begin with a short recall check before adding complexity.")
    if len(takeaways)<5: takeaways.append("Review the last solved step once from memory.")
    homework=[
        {"type":"micro_problem","prompt":f"Solve one fresh {topic} problem without looking at the worked example.","estimated_minutes":10},
        {"type":"feynman","prompt":make_feynman(topic)["instruction"],"estimated_minutes":5},
    ]
    spaced=[]
    for delay in (1,3,7,14): spaced.append({"topic":topic,"review_after_days":delay,"method":"active_recall"})
    next_topic=recent_topics[0] if recent_topics else topic
    return SessionSummary(takeaways=takeaways[:5],homework=homework,spaced_repetition=spaced,next_micro_concept=next_topic)
