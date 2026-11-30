import json
import os
import re
import urllib.parse
from typing import Any
from urllib.parse import quote
from urllib.request import Request as UrlRequest, urlopen
from groq import Groq
from swiggy_mcp import (
    SWIGGY_INSTAMART_ENDPOINT,
    SWIGGY_SCENES_ENDPOINT,
    call_swiggy_mcp_tool,
    get_swiggy_auth_url,
    resolve_swiggy_token,
    discover_product_search_tool,
    parse_swiggy_mcp_response,
)

_LANGUAGE_SCRIPT_MAP = {
    "tenglish": "English-Telugu / Tenglish (Telugu in Roman alphabet, e.g. 'Nenu mekosam best deals kanugonnanu')",
    "te": "Telugu in native Telugu script (తెలుగు)",
    "tanglish": "English-Tamil / Tanglish (Tamil in Roman alphabet)",
    "ta": "Tamil in native Tamil script (தமிழ்)",
    "kanglish": "English-Kannada / Kanglish (Kannada in Roman alphabet)",
    "kn": "Kannada in native Kannada script (ಕನ್ನಡ)",
    "hinglish": "Hinglish (Hindi in Roman alphabet, e.g. 'Maine aapke liye best price find kiya hai')",
    "hi": "Hindi in native Devanagari script (हिन्दी)",
    "en": "English (clear, simple Indian English)",
}

def _get_groq_client() -> Groq | None:
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key:
        return None
    return Groq(api_key=api_key)

def _tavily_search(query: str, include_images: bool = True, max_results: int = 3) -> dict:
    tavily_key = os.getenv("TAVILY_API_KEY", "").strip()
    if not tavily_key:
        return {}
    try:
        req = UrlRequest(
            "https://api.tavily.com/search",
            data=json.dumps({
                "api_key": tavily_key,
                "query": query,
                "include_images": include_images,
                "include_answer": True,
                "max_results": max_results,
            }).encode(),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urlopen(req, timeout=12) as resp:
            return json.loads(resp.read().decode())
    except Exception as e:
        print("Tavily search error:", e)
        return {}


def validate_price_in_snippet(price_str: str, snippet_text: str) -> bool:
    """Validates if the exact price string appears in the retrieved search snippet.
    Accepts price only if digits or exact price string are found verbatim in the snippet.
    """
    if not price_str or not snippet_text:
        return False
    price_str = str(price_str).strip()
    # 1. Direct substring check
    if price_str.lower() in snippet_text.lower():
        return True

    # 2. Extract digits with optional comma/decimal
    match = re.search(r"(\d+(?:,\d+)*(?:\.\d+)?)", price_str)
    if not match:
        return False
    digits_with_comma = match.group(1)
    digits_raw = digits_with_comma.replace(",", "")

    # Look for the exact numeric sequence in snippet, preceded optionally by currency symbols
    pattern = rf"(?:₹|Rs\.?\s*|INR\s*)?\b(?:{re.escape(digits_with_comma)}|{re.escape(digits_raw)})\b"
    return bool(re.search(pattern, snippet_text, re.I))


def _parse_numeric_price(price_str: str) -> float | None:
    """Extracts numeric value from a price string (e.g. '₹14,999' -> 14999.0)."""
    match = re.search(r"(\d+(?:,\d+)*(?:\.\d+)?)", str(price_str))
    if not match:
        return None
    try:
        return float(match.group(1).replace(",", ""))
    except ValueError:
        return None


def _format_deals_speech(clean_q: str, ui_lang: str) -> str:
    l = (ui_lang or "en").lower()
    if l in ("te", "tenglish"):
        return f"{clean_q} కోసం డీల్స్ సెర్చ్ లింక్‌లు సిద్ధం చేశాము. ధరలను చూడటానికి లింక్ నొక్కండి."
    if l in ("ta", "tanglish"):
        return f"{clean_q}-க்கான விற்பனையாளர் தேடல் இணைப்புகள் தயாராக உள்ளன. விலைகளை சரிபார்க்க தட்டவும்."
    if l in ("kn", "kanglish"):
        return f"{clean_q} ಗಾಗಿ ಶಾಪಿಂಗ್ ಹುಡುಕಾಟ ಲಿಂಕ್‌ಗಳು ಸಿದ್ಧವಾಗಿವೆ. ಬೆಲೆಗಳನ್ನು ನೋಡಲು ಲಿಂಕ್ ಒತ್ತಿ."
    if l == "mr":
        return f"{clean_q} साठी रिटेलर सर्च लिंक्स तयार केल्या आहेत. किंमती पाहण्यासाठी लिंकवर टॅप करा."
    if l == "hi":
        return f"मैंने {clean_q} के लिए रिटेलर सर्च लिंक तैयार कर दिए हैं। कीमतें देखने के लिए लिंक पर टैप करें।"
    if l == "hinglish":
        return f"Maine {clean_q} ke liye retailer search links taiyar kar diye hain. Prices check karne ke liye link par tap karein."
    return f"Retailer search links for {clean_q} are ready. Tap to check official prices."


def _format_grocery_speech(provider_name: str, clean_item: str, ui_lang: str) -> str:
    l = (ui_lang or "en").lower()
    if l in ("te", "tenglish"):
        return f"{provider_name} లో {clean_item} కోసం లింక్ సిద్ధంగా ఉంది. ఆర్డర్ చేయడానికి స్విగ్గీ తెరవండి."
    if l in ("ta", "tanglish"):
        return f"{provider_name}-இல் {clean_item}-க்கான இணைப்பு தயாராக உள்ளது. ஆர்டர் செய்ய ஸ்விகியைத் திறக்கவும்."
    if l in ("kn", "kanglish"):
        return f"{provider_name} ನಲ್ಲಿ {clean_item} ಗಾಗಿ ಲಿಂಕ್ ಸಿದ್ಧವಾಗಿದೆ. ಆರ್ಡರ್ ಮಾಡಲು ಸ್ವಿಗ್ಗಿ ತೆರೆಯಿರಿ."
    if l == "mr":
        return f"{provider_name} वर {clean_item} साठी लिंक तयार आहे. ऑर्डर करण्यासाठी स्विगी उघडा."
    if l == "hi":
        return f"{provider_name} पर {clean_item} के लिए लिंक तैयार है। ऑर्डर करने के लिए स्विगी खोलें।"
    if l == "hinglish":
        return f"{provider_name} par {clean_item} ke liye link taiyar hai. Prices dekhne aur order karne ke liye Swiggy open karein."
    return f"Search link for {clean_item} on {provider_name} is ready. Open Swiggy to view prices and order."


def _format_movie_speech(clean_title: str, ui_lang: str) -> str:
    l = (ui_lang or "en").lower()
    if l in ("te", "tenglish"):
        return f"{clean_title} కోసం బుక్‌మైషో సెర్చ్ లింక్ సిద్ధంగా ఉంది. షో సమయాల కోసం బుక్‌మైషో తెరవండి."
    if l in ("ta", "tanglish"):
        return f"{clean_title}-க்கான BookMyShow தேடல் இணைப்பு தயாராக உள்ளது. காட்சிகளுக்கு BookMyShow-ஐத் திறக்கவும்."
    if l in ("kn", "kanglish"):
        return f"{clean_title} ಗಾಗಿ BookMyShow ಲಿಂಕ್ ಸಿದ್ಧವಾಗಿದೆ. ಶೋ ಸಮಯಗಳಿಗಾಗಿ BookMyShow ತೆರೆಯಿರಿ."
    if l == "mr":
        return f"{clean_title} साठी BookMyShow सर्च लिंक तयार आहे. शोच्या वेळा पाहण्यासाठी BookMyShow उघडा."
    if l == "hi":
        return f"{clean_title} के लिए BookMyShow सर्च लिंक तैयार है। शो के समय देखने के लिए BookMyShow खोलें।"
    if l == "hinglish":
        return f"{clean_title} ke liye BookMyShow search link ready hai. Showtimes ke liye BookMyShow open karein."
    return f"BookMyShow search link for {clean_title} is ready. Open BookMyShow to view showtimes."


def search_product_deals(query: str, lang: str = "hi-IN", ui_lang: str = "hinglish") -> dict[str, Any]:
    """Search for product deals across Amazon, Flipkart, Croma, etc.
    Shows prices only if validated verbatim in retrieved search snippets.
    Removes hardcoded badges; shows 'Lowest' only when at least 2 validated prices exist and it is the minimum.
    """
    clean_q = query.replace("buy", "").replace("kharidna hai", "").strip() or query
    encoded_q = quote(clean_q)

    search_query = f"{query} buy online price in India Amazon Flipkart"
    t_data = _tavily_search(search_query, include_images=True, max_results=4)

    images = t_data.get("images", [])
    valid_images = [img for img in images if isinstance(img, str) and img.startswith("http") and not img.endswith(".svg")]
    image_url = valid_images[0] if valid_images else "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=80"

    snippets = []
    if t_data.get("answer"):
        snippets.append(f"Answer: {t_data['answer']}")
    for res in t_data.get("results", []):
        snippets.append(f"Title: {res.get('title')}\nContent: {res.get('content')}\nURL: {res.get('url')}")
    combined_context = "\n---\n".join(snippets)

    client = _get_groq_client()
    script_pref = _LANGUAGE_SCRIPT_MAP.get(ui_lang, "the same language as the user query")
    llm_model = os.getenv("LLM_MODEL", "openai/gpt-oss-20b").strip() or "openai/gpt-oss-20b"

    disclaimer_note = "Prices from search results, may differ on the site"

    if client and combined_context:
        prompt = (
            "You are a price comparison engine for Indian e-commerce (Flipkart, Amazon, Croma). "
            "Analyze the search results below and return a valid JSON object with: "
            '{"title": "Accurate Product Name", '
            '"platforms": ['
            '  {"name": "Flipkart", "price": "exact ₹ price from text or leave empty", "url": "https://www.flipkart.com/search?q=..."}, '
            '  {"name": "Amazon India", "price": "exact ₹ price from text or leave empty", "url": "https://www.amazon.in/s?k=..."}, '
            '  {"name": "Croma", "price": "exact ₹ price from text or leave empty", "url": "https://www.croma.com/searchB?q=..."}'
            '], '
            f'"speech_summary": "1-2 short sentences summarizing the product deals found in {script_pref}"'
            "}. Return ONLY valid JSON."
        )
        try:
            comp = client.chat.completions.create(
                model=llm_model,
                messages=[
                    {"role": "system", "content": prompt},
                    {"role": "user", "content": f"User query: {query}\n\nWeb Search Results:\n{combined_context[:3000]}"},
                ],
                temperature=0.1,
                response_format={"type": "json_object"},
            )
            data = json.loads(comp.choices[0].message.content or "{}")
            platforms = data.get("platforms", [])
            if data.get("title") and platforms:
                # Validate prices against retrieved search snippets
                for p in platforms:
                    raw_price = p.get("price", "")
                    if validate_price_in_snippet(raw_price, combined_context):
                        p["_num"] = _parse_numeric_price(raw_price)
                    else:
                        p["price"] = "Check price"
                        p["_num"] = None

                    # Extract source domain
                    p_url = p.get("url", "")
                    parsed_domain = urllib.parse.urlparse(p_url).netloc
                    p["source_domain"] = parsed_domain or p.get("name", "retailer")

                # Show 'Lowest' only when at least 2 validated prices exist and it is the minimum
                valid_platforms = [p for p in platforms if p.get("_num") is not None]
                if len(valid_platforms) >= 2:
                    min_val = min(p["_num"] for p in valid_platforms)
                    for p in platforms:
                        if p.get("_num") == min_val:
                            p["badge"] = "Lowest"
                        else:
                            p["badge"] = ""
                else:
                    for p in platforms:
                        p["badge"] = ""

                # Clean up temporary field
                for p in platforms:
                    p.pop("_num", None)

                data["image"] = image_url
                data["note"] = disclaimer_note
                data["best_price"] = "Check price"
                if valid_platforms:
                    min_p = min(valid_platforms, key=lambda x: x.get("_num") or 9999999)
                    data["best_price"] = min_p.get("price", "Check price")
                    data["best_platform"] = min_p.get("name", "")
                return data
        except Exception as e:
            print("Product deals Groq parse error:", e)

    # Keyless / offline fallback template: NO fake prices, NO fake badges
    return {
        "title": clean_q.title(),
        "image": image_url,
        "best_price": "Check price",
        "best_platform": "",
        "rating": "",
        "platforms": [
            {
                "name": "Flipkart",
                "price": "Check price",
                "url": f"https://www.flipkart.com/search?q={encoded_q}",
                "badge": "",
                "source_domain": "flipkart.com",
            },
            {
                "name": "Amazon India",
                "price": "Check price",
                "url": f"https://www.amazon.in/s?k={encoded_q}",
                "badge": "",
                "source_domain": "amazon.in",
            },
            {
                "name": "Croma",
                "price": "Check price",
                "url": f"https://www.croma.com/searchB?q={encoded_q}",
                "badge": "",
                "source_domain": "croma.com",
            },
        ],
        "note": disclaimer_note,
        "speech_summary": _format_deals_speech(clean_q, ui_lang),
    }

GROCERY_TRANSLATION_MAP = {
    "doodh": "milk",
    "dudh": "milk",
    "paal": "milk",
    "haalu": "milk",
    "palu": "milk",
    "anda": "eggs",
    "ande": "eggs",
    "guddu": "eggs",
    "muttai": "eggs",
    "motte": "eggs",
    "roti": "bread",
    "pav": "bread",
    "dahi": "curd",
    "perugu": "curd",
    "thayir": "curd",
    "mosaru": "curd",
    "makkhan": "butter",
    "vennai": "butter",
    "benne": "butter",
    "makhan": "butter",
    "pyaaz": "onion",
    "kanda": "onion",
    "ulli": "onion",
    "vengayam": "onion",
    "eerulli": "onion",
    "tamatar": "tomato",
    "thakkali": "tomato",
    "tomato": "tomato",
    "aloo": "potato",
    "batata": "potato",
    "urulaikizhangu": "potato",
    "aalugadda": "potato",
    "aloogadde": "potato",
    "chini": "sugar",
    "shakkar": "sugar",
    "chakkara": "sugar",
    "sakkarai": "sugar",
    "sakkare": "sugar",
    "namak": "salt",
    "uppu": "salt",
    "meeth": "salt",
    "tel": "cooking oil",
    "yennai": "cooking oil",
    "enne": "cooking oil",
    "nune": "cooking oil",
    "chai": "tea",
    "cha": "tea",
    "tea": "tea",
    "coffee": "coffee",
    "maggi": "maggi",
    "noodles": "maggi noodles",
    "biscuit": "biscuits",
    "biscuits": "biscuits",
    "paneer": "paneer",
    "cheese": "cheese",
    "atta": "atta",
    "aata": "atta",
    "gehu": "wheat atta",
    "rice": "rice",
    "chawal": "rice",
    "dal": "toor dal",
    "daal": "dal",
    "palu": "milk",
    "guddu": "egg",
    "gudlu": "eggs",
    "kura": "vegetables",
    "kuralu": "vegetables",
    "paal": "milk",
    "muttai": "eggs",
    "haalu": "milk",
    "motte": "eggs",
}

FOOD_TYPO_MAP = {
    "chiken": "chicken",
    "chikken": "chicken",
    "chickn": "chicken",
    "birani": "biryani",
    "biryany": "biryani",
    "biriyani": "biryani",
    "briyani": "biryani",
    "piza": "pizza",
    "burgur": "burger",
    "chilly": "chilli",
}

SWIGGY_STOP_WORDS = {
    "i", "want", "to", "order", "buy", "get", "need", "please", "can", "you", "me", "a", "an", "the",
    "some", "for", "from", "and", "with", "deliver", "delivery", "search", "find", "bring", "send", "have", "in",
    "swiggy", "instamart", "se", "aur", "mangwa", "do", "dijiye", "lao", "la", "le", "aao", "chahiye",
    "karo", "kar", "bhej", "bhejo", "mujhe", "humko", "hume", "lena", "hai", "karna", "kripya", "par", "pe",
    "kavali", "kavale", "cheyyi", "cheyandi", "pampinchu", "pettu", "pettandi", "naku", "ippudu",
    "venum", "vendum", "pannu", "pannunga", "anupu", "enakku",
    "beku", "maadi", "thanni", "kodi", "nanage",
}

def clean_swiggy_keyword(name: str) -> str:
    """Extracts and normalizes product/food keywords for Swiggy (e.g. 'i want to order chiken birani' -> 'chicken biryani')."""
    if not name:
        return "groceries"
    import re
    s = str(name).strip()
    s = re.sub(r"\(.*?\)", "", s)
    s = re.sub(r"\b\d+\s*(?:plates?|plate|portions?|serving|litre|l|ml|kg|g|gm|pcs|pieces?|pack|packs|tray)?\b", "", s, flags=re.I)
    s = re.sub(r"\b(fresh|farm|pure|organic|best|packet|whole|natural|desi|cow)\b", "", s, flags=re.I)
    
    words = re.findall(r"[A-Za-z\u0900-\u097F\u0C00-\u0C7F\u0B80-\u0BFF\u0C80-\u0CFF]+", s.lower())
    cleaned_tokens = []
    for w in words:
        if w in SWIGGY_STOP_WORDS:
            continue
        corrected = FOOD_TYPO_MAP.get(w, GROCERY_TRANSLATION_MAP.get(w, w))
        if len(corrected) > 1:
            cleaned_tokens.append(corrected)
    
    res = " ".join(cleaned_tokens).strip()
    return res if res else "groceries"

RESTAURANT_FOOD_REGEX = (
    r"\b(biryani|birani|pizza|burger|chicken|chiken|momos|noodles|curry|roll|rolls|thali|dosa|idli|vada|"
    r"sandwich|rice|fried rice|friedrice|meal|meals|paneer tikka|tikka|kebab|kabab|pasta|cake|ice cream|"
    r"icecream|shawarma|paratha|naan|soup|chaat|paneer butter masala|butter chicken|dal makhani|chole bhature|pav bhaji)\b"
)

def search_groceries_swiggy(
    query: str, lang: str = "hi-IN", ui_lang: str = "hinglish", swiggy_token: str | None = None
) -> dict[str, Any]:
    """Queries Swiggy MCP with honest fallback.
    - If food order (e.g. biryani, pizza, burger): routes to Swiggy Food search (swiggy.com/search?query=...).
    - If grocery order (e.g. milk, bread, veggies): routes to Swiggy Instamart (swiggy.com/instamart/search?custom_back=true&query=...).
    - Shows NO fake prices and NO invented items.
    """
    clean_primary_query = clean_swiggy_keyword(query)
    is_restaurant_food = bool(re.search(RESTAURANT_FOOD_REGEX, clean_primary_query, re.I))
    if is_restaurant_food:
        clean_search_url = f"https://www.swiggy.com/search?query={quote(clean_primary_query or 'food')}"
        provider_name = "Swiggy Food"
    else:
        clean_search_url = f"https://www.swiggy.com/instamart/search?custom_back=true&query={quote(clean_primary_query or 'groceries')}"
        provider_name = "Swiggy Instamart"

    auth_token = resolve_swiggy_token(swiggy_token)
    auth_info = get_swiggy_auth_url() if not auth_token else None

    # Discover product search tool once via MCP tools/list
    tool_name, arg_name = discover_product_search_tool(SWIGGY_INSTAMART_ENDPOINT, auth_token)

    parsed_items: list[dict[str, Any]] = []
    if auth_token:
        mcp_res = call_swiggy_mcp_tool(SWIGGY_INSTAMART_ENDPOINT, tool_name, {arg_name: query}, token=auth_token)
        parsed_items = parse_swiggy_mcp_response(mcp_res)

    # If MCP succeeds with products: show ONLY those items, prices and URLs, labelled 'From Swiggy'
    if parsed_items:
        total_sum = 0.0
        has_numeric_price = False
        for it in parsed_items:
            if not it.get("url"):
                kw = clean_swiggy_keyword(it.get("name", ""))
                if is_restaurant_food:
                    it["url"] = f"https://www.swiggy.com/search?query={quote(kw or 'food')}"
                else:
                    it["url"] = f"https://www.swiggy.com/instamart/search?custom_back=true&query={quote(kw or 'groceries')}"
            it["source"] = "From Swiggy"
            num = _parse_numeric_price(it.get("price", ""))
            if num is not None:
                total_sum += num
                has_numeric_price = True

        total_str = f"₹{int(total_sum)}" if has_numeric_price else ""
        return {
            "provider": provider_name,
            "source": "From Swiggy",
            "mcp_server": SWIGGY_INSTAMART_ENDPOINT,
            "items": parsed_items,
            "total": total_str,
            "order_url": clean_search_url,
            "speech_summary": _format_grocery_speech(provider_name, clean_primary_query, ui_lang),
            "swiggy_auth_url": None,
        }

    # If it fails, there is no token, or no key:
    # Show NO prices and NO invented items.
    # Show ONE card for what the user actually asked, with a Swiggy search link built from user's words,
    # labelled 'Open Swiggy to see prices'.
    display_item_name = clean_primary_query.title() if clean_primary_query else (query.strip().title() or "Groceries")
    user_item = {
        "name": display_item_name,
        "qty": "",
        "price": "Open Swiggy to see prices",
        "url": clean_search_url,
        "source": "Open Swiggy to see prices",
    }

    return {
        "provider": provider_name,
        "source": "Open Swiggy to see prices",
        "mcp_server": SWIGGY_INSTAMART_ENDPOINT,
        "eta": "",
        "delivery_fee": "",
        "items": [user_item],
        "total": "",
        "order_url": clean_search_url,
        "swiggy_auth_url": auth_info["auth_url"] if auth_info else None,
        "speech_summary": _format_grocery_speech(provider_name, clean_primary_query, ui_lang),
        "note": "Open Swiggy to see prices",
        "is_demo": True,
    }


def search_movie_tickets(query: str, lang: str = "hi-IN", ui_lang: str = "hinglish") -> dict[str, Any]:
    """Search for movie showtimes, poster, and booking actions.
    Never invents theatres, showtimes, or prices.
    Uses snippet data only when present and validated; otherwise shows BookMyShow search links
    and the text 'Showtimes: open BookMyShow'.
    """
    clean_title = (
        query.replace("tickets", "")
        .replace("ticket", "")
        .replace("book", "")
        .replace("showtimes", "")
        .replace("karna hai", "")
        .title()
        .strip()
        or "Movies"
    )
    bms_url = "https://in.bookmyshow.com/explore/movies"
    pvr_url = "https://www.pvrcinemas.com/movies"

    t_data = _tavily_search(f"{query} movie poster theater showtimes BookMyShow", include_images=True, max_results=3)

    images = t_data.get("images", [])
    valid_images = [img for img in images if isinstance(img, str) and img.startswith("http")]
    poster_url = valid_images[0] if valid_images else "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=500&auto=format&fit=crop&q=80"

    snippets = []
    for res in t_data.get("results", []):
        snippets.append(f"{res.get('title', '')} {res.get('content', '')}")
    snippet_context = " ".join(snippets)

    # Honest fallback: NO invented theatres, NO invented times, NO invented prices
    honest_result: dict[str, Any] = {
        "movie_title": clean_title,
        "poster": poster_url,
        "language_format": "",
        "theaters": [],
        "showtimes_note": "Showtimes: open BookMyShow",
        "booking_url": bms_url,
        "links": [
            {"name": "BookMyShow", "url": bms_url},
            {"name": "PVR Cinemas", "url": pvr_url},
        ],
        "speech_summary": _format_movie_speech(clean_title, ui_lang),
    }

    client = _get_groq_client()
    if not client or not snippet_context:
        return honest_result

    llm_model = os.getenv("LLM_MODEL", "openai/gpt-oss-20b").strip() or "openai/gpt-oss-20b"
    prompt = (
        "You are a movie information assistant. Extract REAL cinema names, showtimes and price ranges "
        "ONLY if they explicitly appear in the search context below. If none appear, return empty theaters list []. "
        "Do NOT invent showtimes, theaters, or prices. "
        'Return valid JSON: {"movie_title": "...", "language_format": "...", "theaters": [{"name": "...", "times": ["..."], "price": "..."}]}'
    )
    try:
        comp = client.chat.completions.create(
            model=llm_model,
            messages=[
                {"role": "system", "content": prompt},
                {"role": "user", "content": f"Context: {snippet_context[:2500]}"},
            ],
            temperature=0.0,
            response_format={"type": "json_object"},
        )
        data = json.loads(comp.choices[0].message.content or "{}")
        extracted_theaters = []
        for t in data.get("theaters", []):
            t_name = str(t.get("name", "")).strip()
            if t_name and t_name.lower() in snippet_context.lower():
                extracted_theaters.append(t)

        honest_result["theaters"] = extracted_theaters
        if data.get("movie_title"):
            honest_result["movie_title"] = data["movie_title"]
        if data.get("language_format"):
            honest_result["language_format"] = data["language_format"]
        return honest_result
    except Exception as e:
        print("Movie Groq parse error:", e)
        return honest_result

