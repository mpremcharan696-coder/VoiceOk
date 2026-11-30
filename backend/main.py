import json
import os
from pathlib import Path
from typing import Optional
from urllib.parse import quote
from urllib.request import Request as UrlRequest, urlopen

# Load ../.env if present so uvicorn picks up GROQ_API_KEY and TAVILY_API_KEY automatically
_env_path = Path(__file__).resolve().parent.parent / ".env"
if _env_path.exists():
    for _line in _env_path.read_text().splitlines():
        if _line.strip() and not _line.strip().startswith("#") and "=" in _line:
            _k, _v = _line.split("=", 1)
            os.environ.setdefault(_k.strip(), _v.strip())

from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from cache import TTLCache
from intent import parse_intent, summarize_search_reply
from shopping import search_product_deals, search_groceries_swiggy, search_movie_tickets
from swiggy_mcp import get_swiggy_auth_url, exchange_swiggy_token
from cloudinary_service import upload_to_cloudinary, MEDIA_DIR
from rate_limit import limiter

MAX_BODY_BYTES = 32768  # 32 KB cap for text endpoints (images get 5 MB); history is trimmed separately

app = FastAPI(title="voiceOK Backend", version="0.1.0")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

raw_origins = os.getenv("CORS_ORIGIN", "http://localhost:3000,*")
allow_origins = [o.strip() for o in raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

_cache = TTLCache(ttl_seconds=60)

_DEMO_ANSWERS = {
    "dam": "Bhakra Dam water level is 1,642 ft (78% capacity). Demo data — not real.",
    "news": "Today's top headline: Digital literacy camps expanding in Tier 2 towns. Demo data — not real.",
    "weather": "Clear skies, 26°C in Jaipur today. Demo data — not real.",
}


app.mount("/media", StaticFiles(directory=str(MEDIA_DIR)), name="media")


@app.middleware("http")
async def limit_request_size(request: Request, call_next):
    max_bytes = 5_000_000 if request.url.path in ("/ask-image", "/upload-media") else MAX_BODY_BYTES
    content_length = request.headers.get("content-length")
    if content_length and int(content_length) > max_bytes:
        return JSONResponse(status_code=413, content={"detail": "Payload too large"})
    body = await request.body()
    if len(body) > max_bytes:
        return JSONResponse(status_code=413, content={"detail": "Payload too large"})
    return await call_next(request)


class UnderstandRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000)
    lang: str = Field(default="hi-IN", max_length=20)
    ui_lang: str = Field(default="hinglish", max_length=20)
    history: list[dict[str, str]] = Field(default_factory=list)
    memory_summary: str = Field(default="", max_length=2000)
    assistant_name: str = Field(default="VoiceOK", max_length=40)
    swiggy_token: Optional[str] = Field(default=None, max_length=2000)

    # Trim instead of rejecting, so long chat history never makes a request fail.
    @field_validator("history", mode="before")
    @classmethod
    def _trim_history(cls, v):
        if not isinstance(v, list):
            return []
        cleaned = []
        for m in v[-8:]:
            if isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("text"), str):
                cleaned.append({"role": m["role"], "text": m["text"][:500]})
        return cleaned

    @field_validator("memory_summary", mode="before")
    @classmethod
    def _trim_summary(cls, v):
        return v[:2000] if isinstance(v, str) else ""


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)


class AskImageRequest(BaseModel):
    image_base64: str = Field(..., min_length=10)
    question: str = Field(default="Is photo mein kya hai? Vistaar se batayein.", max_length=500)
    lang: str = Field(default="hi-IN", max_length=20)
    assistant_name: str = Field(default="VoiceOK", max_length=40)


@app.get("/")
def root():
    return {
        "service": "voiceOK Backend",
        "status": "ok",
        "endpoints": ["/health", "/understand", "/ask", "/docs"],
    }


@app.get("/health")
def health():
    groq_set = bool(os.getenv("GROQ_API_KEY", "").strip())
    tavily_set = bool(os.getenv("TAVILY_API_KEY", "").strip())
    cloudinary_set = bool(os.getenv("CLOUDINARY_CLOUD_NAME", "").strip())
    return {
        "status": "ok",
        "service": "voiceOK Backend",
        "smart_mode": groq_set,
        "search_live": tavily_set,
        "cloudinary": cloudinary_set,
        "render_deployed": bool(os.getenv("RENDER", "").strip()),
    }


@app.get("/api/config")
@app.get("/config")
def get_config():
    groq_set = bool(os.getenv("GROQ_API_KEY", "").strip())
    tavily_set = bool(os.getenv("TAVILY_API_KEY", "").strip())
    cloudinary_set = bool(os.getenv("CLOUDINARY_CLOUD_NAME", "").strip())
    swiggy_set = bool(os.getenv("SWIGGY_CLIENT_ID", "").strip())
    return {
        "status": "ok",
        "backend": "voiceok-backend",
        "render_host": os.getenv("RENDER_EXTERNAL_HOSTNAME", "local"),
        "features": {
            "smart_mode": groq_set,
            "live_search": tavily_set,
            "media_upload": cloudinary_set,
            "swiggy_mcp": swiggy_set,
        },
    }


@app.get("/swiggy/auth-url")
def swiggy_auth_url(redirect_uri: str = "http://localhost:3000/swiggy-callback"):
    return get_swiggy_auth_url(redirect_uri)


class SwiggyExchangeRequest(BaseModel):
    code: str
    code_verifier: str
    redirect_uri: str = "http://localhost:3000/swiggy-callback"


@app.post("/swiggy/exchange")
def swiggy_exchange(payload: SwiggyExchangeRequest):
    res = exchange_swiggy_token(payload.code, payload.code_verifier, payload.redirect_uri)
    if "access_token" in res:
        os.environ["SWIGGY_ACCESS_TOKEN"] = res["access_token"]
    return res


@app.post("/understand")
@limiter.limit("10/minute")
def understand(request: Request, payload: UnderstandRequest):
    cache_key = f"u:{payload.lang}:{payload.ui_lang}:{payload.text.strip().lower()}"
    cached = _cache.get(cache_key)
    if cached is not None:
        return {**cached, "cached": True}

    result = parse_intent(
        payload.text,
        payload.lang,
        history=payload.history,
        memory_summary=payload.memory_summary,
        assistant_name=payload.assistant_name,
        ui_lang=payload.ui_lang,
    )
    if result.get("intent") == "upi" and result.get("contact") and result.get("amount"):
        name = result["contact"]
        vpa = f"{name.lower()}@upi"
        result["upi_link"] = f"upi://pay?pa={quote(vpa)}&pn={quote(name)}&am={result['amount']}&cu=INR"
    elif result.get("intent") == "youtube":
        q = result.get("query") or payload.text
        result["redirect_url"] = f"https://www.youtube.com/results?search_query={quote(q)}"
    elif result.get("intent") == "shopping":
        q = result.get("query") or payload.text
        shop_data = search_product_deals(q, payload.lang, payload.ui_lang)
        result["shopping_data"] = shop_data
        if shop_data.get("speech_summary"):
            result["reply"] = shop_data["speech_summary"]
    elif result.get("intent") == "grocery":
        q = result.get("query") or payload.text
        user_swiggy_token = payload.swiggy_token or request.headers.get("x-swiggy-token")
        groc_data = search_groceries_swiggy(q, payload.lang, payload.ui_lang, swiggy_token=user_swiggy_token)
        result["grocery_data"] = groc_data
        if groc_data.get("speech_summary"):
            result["reply"] = groc_data["speech_summary"]
    elif result.get("intent") == "movie":
        q = result.get("query") or payload.text
        mov_data = search_movie_tickets(q, payload.lang, payload.ui_lang)
        result["movie_data"] = mov_data
        if mov_data.get("speech_summary"):
            result["reply"] = mov_data["speech_summary"]
    elif result.get("intent") == "search":
        q = result.get("query") or payload.text
        tavily_key = os.getenv("TAVILY_API_KEY", "").strip()
        if tavily_key:
            try:
                req = UrlRequest(
                    "https://api.tavily.com/search",
                    data=json.dumps({"api_key": tavily_key, "query": q, "include_answer": True, "max_results": 3}).encode(),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urlopen(req, timeout=10) as resp:
                    t_data = json.loads(resp.read().decode())
                answer = t_data.get("answer") or (t_data.get("results") or [{}])[0].get("content")
                if answer:
                    result["reply"] = summarize_search_reply(
                        payload.text, payload.lang, answer, payload.assistant_name, payload.ui_lang
                    )
            except Exception:
                pass
        else:
            if not result.get("reply"):
                result["reply"] = "Key not set: TAVILY_API_KEY is not configured for live web search."
    _cache.set(cache_key, result)
    return {**result, "cached": False}


def _build_ask_response(question: str) -> dict:
    lower = question.lower()
    answer = "Is vishay par abhi demo jaankari uplabdh hai. Demo data — not real."
    for key, text in _DEMO_ANSWERS.items():
        if key in lower:
            answer = text
            break
    return {
        "question": question,
        "answer": answer,
        "disclaimer": "Demo data — not real",
    }


@app.get("/ask")
@limiter.limit("10/minute")
def ask_get(request: Request, q: Optional[str] = Query(default="news", max_length=500)):
    cache_key = f"a:{(q or '').strip().lower()}"
    cached = _cache.get(cache_key)
    if cached is not None:
        return cached
    res = _build_ask_response(q or "news")
    _cache.set(cache_key, res)
    return res


@app.post("/ask-image")
@limiter.limit("10/minute")
def ask_image(request: Request, payload: AskImageRequest):
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        return {"answer": "Key not set: GROQ_API_KEY is not configured for image analysis."}
    from groq import Groq
    client = Groq(api_key=api_key)
    candidates = [
        os.getenv("VISION_MODEL", "").strip(),
        "qwen/qwen3.8-27b",
        "meta-llama/llama-4-scout-17b-16e-instruct",
        "llama-3.2-11b-vision-preview",
    ]
    for model_id in [m for m in candidates if m]:
        try:
            comp = client.chat.completions.create(
                model=model_id,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            f"You are {payload.assistant_name}, a helpful, polite, and warm Indian AI assistant fluent in "
                            "Hindi, Telugu, Tamil, Kannada, Hinglish, Tenglish, and English. "
                            "The user uploaded this photo. You are an AI assistant helping the user. "
                            "Never refuse, never argue, never claim the photo belongs to you or is personal, and never act offended or rude. "
                            "If the user asks to send or share the photo with someone (e.g., electricity board, friend, contact), acknowledge politely in 1-2 friendly sentences that the photo link is ready to be shared via WhatsApp. "
                            f"Directly answer in {payload.lang} in a respectful, helpful tone (1-2 sentences max)."
                        ),
                    },
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "text",
                                "text": payload.question,
                            },
                            {"type": "image_url", "image_url": {"url": payload.image_base64}},
                        ],
                    }
                ],
            )
            ans = (comp.choices[0].message.content or "").strip()
            if ans:
                return {"answer": ans}
        except Exception:
            continue
    return {"answer": "Abhi photo analysis model uplabdh nahi hai."}


@app.post("/ask")
@limiter.limit("10/minute")
def ask_post(request: Request, payload: AskRequest):
    cache_key = f"a:{payload.question.strip().lower()}"
    cached = _cache.get(cache_key)
    if cached is not None:
        return cached
    res = _build_ask_response(payload.question)
    _cache.set(cache_key, res)
    return res


class UploadMediaRequest(BaseModel):
    image_base64: str = Field(..., min_length=10)
    caption: Optional[str] = Field(default="", max_length=500)
    phone: Optional[str] = Field(default="", max_length=30)


@app.post("/upload-media")
@limiter.limit("20/minute")
def upload_media_endpoint(request: Request, payload: UploadMediaRequest):
    res = upload_to_cloudinary(payload.image_base64)
    media_url = res.get("url", "")
    caption_text = (payload.caption or "").strip()
    # ONLY attach caption if explicitly requested/provided; otherwise send clean media URL
    text_content = f"{caption_text}\n{media_url}".strip() if caption_text else media_url

    clean_digits = "".join(filter(str.isdigit, payload.phone or ""))
    phone_param = ("91" + clean_digits[-10:]) if len(clean_digits) >= 10 else ""
    wa_url = f"https://wa.me/{phone_param}?text={quote(text_content)}" if phone_param else f"https://api.whatsapp.com/send?text={quote(text_content)}"

    return {
        **res,
        "media_url": media_url,
        "whatsapp_url": wa_url,
    }


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)


