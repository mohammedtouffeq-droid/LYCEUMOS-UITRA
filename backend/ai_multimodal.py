"""V5 multimodal study engine: image/OCR + visual explanation."""
import os, base64, json, re, logging, requests
logger = logging.getLogger("educore")
API_KEY = os.environ.get("ANTHROPIC_API_KEY", "")
API_URL = "https://api.anthropic.com/v1/messages"
MODEL = "claude-sonnet-4-6"

ALLOWED = {"image/jpeg":"jpeg", "image/png":"png", "image/webp":"webp", "image/gif":"gif"}
MAX_BYTES = 8 * 1024 * 1024

def analyze_image(raw: bytes, media_type: str, question: str = ""):
    if len(raw) > MAX_BYTES:
        raise ValueError("Image is too large. Maximum size is 8 MB.")
    if media_type not in ALLOWED:
        raise ValueError("Please upload a JPG, PNG, WEBP, or GIF image.")
    if not API_KEY:
        return {"mode":"demo", "text":"Demo mode: add ANTHROPIC_API_KEY to enable visual study analysis.", "structured": None}
    prompt = (
        "You are EduCore Vision, a careful educational assistant. Analyze the attached study image. "
        "If it contains a question, solve it step by step. If it contains notes, explain and organize the key ideas. "
        "Read visible text accurately and never invent unreadable details. "
        "Return ONLY JSON with keys: extracted_text, answer, explanation, key_points, confidence. "
        "confidence must be high, medium, or low. key_points must be an array of short strings."
    )
    if question.strip():
        prompt += "\nStudent request: " + question.strip()[:4000]
    payload = {
        "model": MODEL, "max_tokens": 1800, "system": prompt,
        "messages":[{"role":"user","content":[
            {"type":"image","source":{"type":"base64","media_type":media_type,"data":base64.b64encode(raw).decode()}},
            {"type":"text","text":"Study this image and respond in the requested JSON format."}
        ]}]
    }
    headers={"x-api-key":API_KEY,"anthropic-version":"2023-06-01","content-type":"application/json"}
    try:
        r=requests.post(API_URL,json=payload,headers=headers,timeout=60)
        r.raise_for_status(); data=r.json()
        text="\n".join(b.get("text","") for b in data.get("content",[]) if b.get("type")=="text").strip()
        text=re.sub(r"^```json|```$","",text,flags=re.MULTILINE).strip()
        parsed=json.loads(text)
        if not isinstance(parsed,dict): raise ValueError("Invalid AI response")
        parsed.setdefault("key_points",[]); parsed.setdefault("confidence","medium")
        return {"mode":"ai","text":parsed.get("answer") or parsed.get("explanation") or "Analysis complete.","structured":parsed}
    except Exception as e:
        logger.error("Vision analysis failed: %s",e,exc_info=True)
        return {"mode":"fallback","text":"I couldn't analyze that image right now. Please try again.","structured":None}
