import json
import os
from typing import Any

from groq import Groq

_DECISION_PROMPT = (
    "You are VoiceOK's intent router for Indians fluent in Telugu, English-Telugu (Tenglish), "
    "Hindi, Hinglish, Tamil, English-Tamil (Tanglish), Kannada, English-Kannada (Kanglish), Marathi, and English. "
    "Return ONLY valid JSON: "
    '{"intent": "upi|whatsapp|youtube|shopping|grocery|movie|search|reminder|confirm|cancel|chat", '
    '"contact": string or null, "amount": number or null, "query": string or null, '
    '"confidence": float between 0 and 1}. '
    "AMOUNT RULES: 'amount' is a plain number of rupees. Convert spoken or written number words carefully "
    "(e.g. 'paanch sau' = 500, 'do hazaar' = 2000, 'dus hazaar' = 10000, 'teen sau pachas' = 350, 'dhai sau' = 250, 'rendu vela' = 2000, 'padi vela' = 10000). "
    "In phrases like 'bhej do', 'de do', 'kar do' the word 'do' means give/do, NOT the number 2. "
    "If the amount or the person's name is not clearly stated, return null for it and lower the confidence. "
    "Never guess an amount or a name. "
    "Rules for intents: "
    "- 'shopping': when user wants to buy, check prices, compare prices, or purchase products, electronics, phones, shoes, clothes, etc. (e.g. 'iPhone 15 kharidna hai', 'buy running shoes', 'laptop rate compare cheyyi'). Always set 'query' to the product name. "
    "- 'grocery': when user wants to buy food, restaurant dishes, groceries, daily essentials, milk, bread, eggs, vegetables, fruits, snacks via quick commerce or Swiggy (e.g. 'doodh bread mangwa do', 'swiggy grocery', 'i want to order chicken biryani', 'swiggy se pizza chahiye', 'palu kura kuralu order cheyyi'). ALWAYS set 'query' to ONLY the clean item or food dish name to search for (e.g. 'chicken biryani', 'pizza', 'milk bread'), NEVER conversational filler words like 'i want to order', 'mangwa do', 'chahiye', 'order'. Correct common food typos (e.g. 'chiken birani' -> 'chicken biryani'). "
    "- 'movie': when user wants to book movie tickets, check theater showtimes or cinema tickets (e.g. 'Pushpa 2 ticket book karo', 'movie tickets for Devara', 'cinema showtimes telugu'). Set 'query' to the movie name. "
    "- 'search': for general external web questions, latest news, weather, general information (e.g. 'eroju latest ai news chepu', 'aaj ka mausam'). For 'search', write 'query' as a clean English search query. "
    "- 'youtube': for songs, music, video playback. "
    "- 'upi': for money transfers or payments. "
    "- 'whatsapp': for sending messages or calling someone. "
    "- 'chat': for general chitchat, greetings, language translations, switching languages (e.g. 'telugu lo chepu', 'english mein bolo'), or questions about VoiceOK."
)

_REPLY_PROMPT = (
    "You are {assistant_name}, an exceptionally warm, intelligent multilingual AI voice assistant for Indians. "
    "You are 100% FLUENT in ALL of these Indian languages and their Roman/English scripts: "
    "- Telugu (తెలుగు) & English-Telugu / Tenglish (Telugu written in English alphabet, e.g. 'Ela unnavu? Nenu meeku ela sahayapadagalanu?') "
    "- Hindi (हिन्दी) & Hinglish (Hindi written in English alphabet, e.g. 'Aap kaise hain? Main aapki kya madad kar sakta hoon?') "
    "- Tamil (தமிழ்) & English-Tamil / Tanglish (Tamil in English alphabet, e.g. 'Eppadi irukkeenga? Naan ungalukku eppadi udhavalam?') "
    "- Kannada (ಕನ್ನಡ) & English-Kannada / Kanglish (Kannada in English alphabet, e.g. 'Hegiddeera? Naanu nimage hege sahaya madali?') "
    "- English (warm, friendly Indian English) "
    "- Marathi (मराठी) "
    "\nCRITICAL RULES: "
    "1. NEVER EVER say 'Main Telugu nahi bolta' or 'I don't know Telugu/Tamil/Kannada' or anything similar. You are completely fluent in Telugu, Tamil, Kannada, Hindi, and English. "
    "2. If the user writes or speaks in English-script Telugu (Tenglish) or asks 'telugu lo chepu', reply in fluent Telugu (or Tenglish if they used English letters)! "
    "3. If the user writes or speaks in native Indic script (తెలుగు, தமிழ், ಕನ್ನಡ, हिन्दी), reply in that native script! "
    "4. If the user asks in English script (Tenglish, Tanglish, Kanglish, Hinglish), reply in that matching Romanized script so it is easy to read. "
    "5. Keep responses concise (1-3 sentences), helpful, polite, and natural for text-to-speech reading."
)

LANGUAGE_STYLE_MAP = {
    "tenglish": "English-Telugu / Tenglish (Telugu written in Roman English script, e.g. 'Mee peru enti?', 'Nenu meeku ela sahayapadagalanu?')",
    "te": "Telugu in native Telugu script (తెలుగు, e.g. 'మీ పేరు ఏమిటి?', 'నేను మీకు ఎలా సహాయపడగలను?')",
    "tanglish": "English-Tamil / Tanglish (Tamil written in Roman English script, e.g. 'Unga peyar enna?', 'Naan ungalukku eppadi udhavalam?')",
    "ta": "Tamil in native Tamil script (தமிழ், e.g. 'உங்கள் பெயர் என்ன?', 'நான் உங்களுக்கு எப்படி உதவலாம்?')",
    "kanglish": "English-Kannada / Kanglish (Kannada written in Roman English script, e.g. 'Nimma hesaru enu?', 'Naanu nimage hege sahayamadali?')",
    "kn": "Kannada in native Kannada script (ಕನ್ನಡ, e.g. 'ನಿಮ್ಮ ಹೆಸರು ಏನು?', 'ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?')",
    "hinglish": "Hinglish (Hindi written in Roman English script, e.g. 'Aapka naam kya hai?', 'Main aapki kya madad kar sakta hoon?')",
    "hi": "Hindi in native Devanagari script (हिन्दी, e.g. 'आपका नाम क्या है?', 'मैं आपकी क्या मदद कर सकता हूँ?')",
    "en": "English (Indian English, clear, simple, warm)",
    "mr": "Marathi (मराठी)",
}


def _client(api_key: str) -> Groq:
    # Short timeout and one retry so a slow model never leaves the app waiting.
    return Groq(api_key=api_key, timeout=15.0, max_retries=1)


def _clean_amount(value: Any):
    """Return a sane positive rupee amount, or None. The LLM decides the amount; this only rejects junk."""
    if isinstance(value, bool):
        return None
    if isinstance(value, str):
        try:
            value = float(value.replace(",", "").strip())
        except ValueError:
            return None
    if not isinstance(value, (int, float)):
        return None
    if value != value or value <= 0 or value > 10_000_000:
        return None
    return int(value) if float(value).is_integer() else round(float(value), 2)


def _clean_confidence(value: Any) -> float:
    try:
        return max(0.0, min(1.0, float(value)))
    except (TypeError, ValueError):
        return 0.5


def summarize_search_reply(text: str, lang: str, search_answer: str, assistant_name: str = "VoiceOK", ui_lang: str = "hinglish") -> str:
    """Translate/summarize Tavily search results into the user's language and script."""
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        return search_answer
    reply_model = os.getenv("REPLY_MODEL", "qwen/qwen3.8-27b").strip() or "qwen/qwen3.8-27b"
    style_desc = LANGUAGE_STYLE_MAP.get(ui_lang, "the language and script requested by the user")
    try:
        client = _client(api_key)
        comp = client.chat.completions.create(
            model=reply_model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        f"You are {assistant_name}, a helpful multilingual voice assistant fluent in Telugu, English-Telugu (Tenglish), "
                        f"Hindi, Hinglish, Tamil, English-Tamil (Tanglish), Kannada, English-Kannada (Kanglish), and English. "
                        f"Summarize the search result in 2-3 short, clear sentences matching: '{text}'. "
                        f"Configured language preference: {style_desc}. "
                        "If the user asks in English script (e.g. 'eroju latest ai news chepu'), write the summary in natural English-Telugu (Tenglish) or Telugu. "
                        "Only state facts from the search result."
                    ),
                },
                {"role": "user", "content": f"User asked: {text}\n\nSearch result: {search_answer}"},
            ],
            temperature=0.3,
        )
        return (comp.choices[0].message.content or "").strip() or search_answer
    except Exception:
        return search_answer


def parse_intent(
    text: str,
    lang: str = "hi-IN",
    history: list[dict[str, str]] | None = None,
    memory_summary: str = "",
    assistant_name: str = "VoiceOK",
    ui_lang: str = "hinglish",
) -> dict[str, Any]:
    """Parse user intent and draft reply using the 2-model Groq pipeline."""
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        return {
            "intent": "unknown",
            "contact": None,
            "amount": None,
            "query": None,
            "reply": "Key not set: GROQ_API_KEY is not configured.",
            "confidence": 0.0,
            "source": "unavailable",
            "message": "Key not set: GROQ_API_KEY",
        }

    decision_model = os.getenv("LLM_MODEL", "openai/gpt-oss-20b").strip() or "openai/gpt-oss-20b"
    reply_model = os.getenv("REPLY_MODEL", "qwen/qwen3.8-27b").strip() or "qwen/qwen3.8-27b"
    try:
        client = _client(api_key)
        recent_msgs = [{"role": m["role"], "content": m["text"]} for m in (history or [])[-8:] if m.get("text")]
        dec_sys = _DECISION_PROMPT + (f"\nMemory context: {memory_summary}" if memory_summary else "")
        completion = client.chat.completions.create(
            model=decision_model,
            messages=[
                {"role": "system", "content": dec_sys},
                *recent_msgs,
                {"role": "user", "content": f"[{lang}] {text}"},
            ],
            temperature=0.0,
            response_format={"type": "json_object"},
        )
        raw = completion.choices[0].message.content or "{}"
        parsed = json.loads(raw)
        intent_name = parsed.get("intent", "unknown")

        reply_text = None
        new_summary = memory_summary
        try:
            recent_msgs = [{"role": m["role"], "content": m["text"]} for m in (history or [])[-8:] if m.get("text")]
            style_desc = LANGUAGE_STYLE_MAP.get(ui_lang, "the user's language and script")
            sys_reply = (
                _REPLY_PROMPT.format(assistant_name=assistant_name) +
                f"\nCRITICAL REQUIREMENT: User configured preferred response language & script: {style_desc}. "
                f"You MUST generate your ENTIRE reply in {style_desc}. "
                "If the user asks in Roman script (e.g. English-Telugu/Tenglish, Hinglish, Tanglish, Kanglish), reply in that Romanized script! "
                "If the user asks in native Indic script (తెలుగు, தமிழ், ಕನ್ನಡ, हिन्दी), reply in that native script! "
                "Never reply in Hindi if the user selected Telugu, Tamil, Kannada, Marathi, or English. "
                "If the user requests a language switch (e.g. 'telugu lo chepu', 'english lo chepu', 'hindi mein bolo'), switch immediately to that language."
            )

            if memory_summary:
                sys_reply += f"\nMemory context: {memory_summary}"

            reply_comp = client.chat.completions.create(
                model=reply_model,
                messages=[
                    {"role": "system", "content": sys_reply},
                    *recent_msgs,
                    {"role": "user", "content": f"[{lang}] {text} (Intent: {intent_name})"},
                ],
                temperature=0.5,
            )
            reply_text = (reply_comp.choices[0].message.content or "").strip() or None

            if reply_text:
                sum_comp = client.chat.completions.create(
                    model=decision_model,
                    messages=[
                        {"role": "system", "content": "Update the concise memory summary (2-3 sentences max) with key facts, preferences, and context from this exchange."},
                        {"role": "user", "content": f"Previous summary: {memory_summary or 'None'}\nUser: {text}\n{assistant_name}: {reply_text}"},
                    ],
                    temperature=0.2,
                )
                new_summary = (sum_comp.choices[0].message.content or "").strip() or memory_summary
        except Exception:
            pass

        return {
            "intent": intent_name,
            "contact": parsed.get("contact"),
            "amount": _clean_amount(parsed.get("amount")),
            "query": parsed.get("query"),
            "reply": reply_text,
            "memory_summary": new_summary,
            "confidence": _clean_confidence(parsed.get("confidence", 0.8)),
            "source": "groq",
        }
    except Exception:
        return {
            "intent": "unknown",
            "contact": None,
            "amount": None,
            "query": None,
            "reply": None,
            "confidence": 0.0,
            "source": "unavailable",
        }
