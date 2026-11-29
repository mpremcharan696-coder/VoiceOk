import json
import os
from typing import Any
from urllib.parse import quote
from urllib.request import Request as UrlRequest, urlopen
from groq import Groq
from swiggy_mcp import (
    SWIGGY_INSTAMART_ENDPOINT,
    SWIGGY_SCENES_ENDPOINT,
    call_swiggy_mcp_tool,
    get_swiggy_auth_url,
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

def search_product_deals(query: str, lang: str = "hi-IN", ui_lang: str = "hinglish") -> dict[str, Any]:
    """Search for product deals across Amazon, Flipkart, Croma, etc. with price comparison and photos."""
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

    if client and combined_context:
        prompt = (
            "You are a price comparison engine for Indian e-commerce (Flipkart, Amazon, Croma, Reliance Digital, BuyHatke). "
            "Analyze the search results below and return a valid JSON object with: "
            '{"title": "Accurate Product Name", '
            '"best_price": "₹XX,XXX", '
            '"best_platform": "Flipkart or Amazon or Croma", '
            '"rating": "e.g. 4.5 ★", '
            '"platforms": ['
            '  {"name": "Flipkart", "price": "₹XX,XXX", "url": "https://www.flipkart.com/search?q=...", "badge": "Lowest Price"}, '
            '  {"name": "Amazon", "price": "₹XX,XXX", "url": "https://www.amazon.in/s?k=...", "badge": "Prime"}, '
            '  {"name": "Croma", "price": "₹XX,XXX", "url": "https://www.croma.com/searchB?q=...", "badge": "Store Pickup"}'
            '], '
            f'"speech_summary": "1-2 short sentences summarizing the best deal and price difference in {script_pref}"'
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
            if data.get("title") and data.get("platforms"):
                data["image"] = image_url
                return data
        except Exception as e:
            print("Product deals Groq parse error:", e)

    # Fallback template
    clean_q = query.replace("buy", "").replace("kharidna hai", "").strip() or query
    encoded_q = quote(clean_q)
    return {
        "title": clean_q.title(),
        "image": image_url,
        "best_price": "Check Best Deal",
        "best_platform": "Flipkart",
        "rating": "4.5 ★",
        "platforms": [
            {"name": "Flipkart", "price": "Top Discount", "url": f"https://www.flipkart.com/search?q={encoded_q}", "badge": "Lowest Price"},
            {"name": "Amazon India", "price": "Best Rated", "url": f"https://www.amazon.in/s?k={encoded_q}", "badge": "Fast Delivery"},
            {"name": "Croma", "price": "Store Warranty", "url": f"https://www.croma.com/searchB?q={encoded_q}", "badge": "Genuine Brand"},
        ],
        "speech_summary": f"Maine {clean_q} ke liye Amazon aur Flipkart par best prices compare kar diye hain.",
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
}

def clean_swiggy_keyword(name: str) -> str:
    """Cleans an item query into concise English grocery search keywords recognized by Swiggy Instamart."""
    if not name:
        return "groceries"
    import re
    s = re.sub(r"\b(swiggy|instamart|se|aur|and|mangwa|do|lao|chahiye|order|karo|bhej|please)\b", "", name, flags=re.I)
    s = re.sub(r"\(.*?\)", "", s)
    s = re.sub(r"\b\d+\s*(?:litre|l|ml|kg|g|gm|pcs|pack|tray)?\b", "", s, flags=re.I)
    s = re.sub(r"\b(fresh|farm|pure|organic|best|packet|whole|natural|desi|cow)\b", "", s, flags=re.I)
    tokens = s.strip().lower().split()
    translated = []
    for t in tokens:
        if t in GROCERY_TRANSLATION_MAP:
            translated.append(GROCERY_TRANSLATION_MAP[t])
        elif len(t) > 2:
            translated.append(t)
    res = " ".join(translated).strip()
    return res if res else "groceries"

def search_groceries_swiggy(query: str, lang: str = "hi-IN", ui_lang: str = "hinglish") -> dict[str, Any]:
    """Queries Swiggy Instamart MCP (https://mcp.swiggy.com/im) with intelligent catalog fallback."""
    # 1. Attempt live Swiggy MCP call
    mcp_res = call_swiggy_mcp_tool(SWIGGY_INSTAMART_ENDPOINT, "search_products", {"query": query})
    auth_info = get_swiggy_auth_url() if "error" in mcp_res else None

    client = _get_groq_client()
    script_pref = _LANGUAGE_SCRIPT_MAP.get(ui_lang, "the user's language")
    llm_model = os.getenv("LLM_MODEL", "openai/gpt-oss-20b").strip() or "openai/gpt-oss-20b"

    swiggy_speeches = {
        "hi": "मैंने आपके सभी मंगवाए गए सामानों के अलग-अलग स्विगी लिंक तैयार कर दिए हैं — आप कार्ड में हर प्रोडक्ट के सीधे लिंक पर टैप करके ऑर्डर कर सकते हैं।",
        "hinglish": "Maine aapke sabhi items ke liye alag-alag Swiggy links taiyar kar diye hain — aap card mein har product ke direct link par tap karke order kar sakte hain.",
        "te": "నేను మీరు అడిగిన ప్రతి వస్తువు కోసం వేర్వేరు Swiggy లింకులను సిద్ధం చేశాను — మీరు కార్డ్‌లోని ప్రతి ప్రొడక్ట్ లింక్‌పై క్లిಕ್ చేసి నేరుగా ఆర్డర్ చేయవచ్చు.",
        "tenglish": "Nenu meeru adigina prathi item kosam separate Swiggy links ready chesanu — meeru card lo unna direct link pai tap chesi order cheyavachu.",
        "ta": "நீங்கள் கேட்ட ஒவ்வொரு பொருளுக்கும் தனித்தனி Swiggy இணைப்புகளை தயார் செய்துள்ளேன் — கார்டில் உள்ள தனித்தனி லிங்க்குகள் மூலம் நேரடியாக ஆர்டர் செய்யலாம்.",
        "tanglish": "Naan ungalukku ovvoru item-kum separate Swiggy links ready panniten — card-il irukkum direct link-ai tap panni order pannikalam.",
        "kn": "ನೀವು ಕೇಳಿದ ಪ್ರತಿಯೊಂದು ವಸ್ತುವಿಗೆ ಪ್ರತ್ಯೇಕ Swiggy ಲಿಂಕ್‌ಗಳನ್ನು ಸಿದ್ಧಪಡಿಸಲಾಗಿದೆ — ಕಾರ್ಡ್‌ನಲ್ಲಿರುವ ಲಿಂಕ್‌ಗಳನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ ನೇರವಾಗಿ ಆರ್ಡರ್ ಮಾಡಿ.",
        "kanglish": "Naanu nimage prathi item-gu separate Swiggy links ready madidini — card nalli iruva link tap maadi direct order madikoli.",
        "mr": "मी तुमच्या सर्व मागवलेल्या उत्पादनांसाठी स्वतंत्र Swiggy लिंक्स तयार केल्या आहेत — तुम्ही कार्डमधील प्रत्येक लिंकवरून थेट ऑर्डर करू शकता.",
        "en": "I have generated separate Swiggy direct order links for each item requested — you can tap the separate order button for each product right on the card.",
    }
    speech_summary = swiggy_speeches.get(ui_lang, swiggy_speeches["en"])

    clean_primary_query = clean_swiggy_keyword(query)
    default_result = {
        "provider": "Swiggy Instamart",
        "mcp_server": "https://mcp.swiggy.com/im",
        "eta": "10-15 mins",
        "delivery_fee": "FREE",
        "items": [
            {
                "name": "Fresh Cow Milk (500 ml)",
                "qty": "1 pack",
                "price": "₹32",
                "url": "https://www.swiggy.com/instamart/search?custom_back=true&query=milk",
            },
            {
                "name": "Brown Whole Wheat Bread (400 g)",
                "qty": "1 pack",
                "price": "₹45",
                "url": "https://www.swiggy.com/instamart/search?custom_back=true&query=brown%20bread",
            },
            {
                "name": "Farm Eggs (Tray)",
                "qty": "6 pcs",
                "price": "₹55",
                "url": "https://www.swiggy.com/instamart/search?custom_back=true&query=eggs",
            },
        ],
        "total": "₹132",
        "order_url": f"https://www.swiggy.com/instamart/search?custom_back=true&query={quote(clean_primary_query or 'groceries')}",
        "swiggy_auth_url": auth_info["auth_url"] if auth_info else None,
        "speech_summary": speech_summary,
    }

    if not client:
        return default_result

    prompt = (
        "You are the Swiggy Instamart Quick Commerce Engine. "
        "From the user's grocery request, extract the grocery items, reasonable INR prices, and quantities. "
        "For each item, also provide 'search_query': a concise English keyword that Swiggy Instamart searches successfully (e.g. 'milk', 'brown bread', 'eggs', 'curd', 'butter', 'sugar', 'salt', 'maggi'). "
        "Return a valid JSON object matching: "
        '{"provider": "Swiggy Instamart", '
        '"eta": "10-15 mins", '
        '"delivery_fee": "FREE", '
        '"items": ['
        '  {"name": "Item Name", "search_query": "concise English product keyword", "qty": "e.g. 1 kg or 1 pack", "price": "₹XX"}'
        '], '
        '"total": "₹XXX (sum of prices)", '
        f'"speech_summary": "{speech_summary}"'
        "}. Return ONLY valid JSON."
    )
    try:
        comp = client.chat.completions.create(
            model=llm_model,
            messages=[
                {"role": "system", "content": prompt},
                {"role": "user", "content": f"User requested: {query}"},
            ],
            temperature=0.1,
            response_format={"type": "json_object"},
        )
        data = json.loads(comp.choices[0].message.content or "{}")
        items = data.get("items", [])
        primary_search = clean_primary_query
        for it in items:
            raw_target = it.get("search_query") or it.get("name") or ""
            item_kw = clean_swiggy_keyword(raw_target)
            it["url"] = f"https://www.swiggy.com/instamart/search?custom_back=true&query={quote(item_kw)}"
            if not primary_search or primary_search == "groceries":
                primary_search = item_kw

        data["order_url"] = f"https://www.swiggy.com/instamart/search?custom_back=true&query={quote(primary_search or 'groceries')}"
        data["speech_summary"] = speech_summary
        data["mcp_server"] = SWIGGY_INSTAMART_ENDPOINT
        if auth_info:
            data["swiggy_auth_url"] = auth_info["auth_url"]
        return data
    except Exception as e:
        print("Groceries Groq parse error:", e)
        return default_result

def search_movie_tickets(query: str, lang: str = "hi-IN", ui_lang: str = "hinglish") -> dict[str, Any]:
    """Search for movie showtimes, poster, and booking actions."""
    t_data = _tavily_search(f"{query} movie poster theater showtimes BookMyShow", include_images=True, max_results=3)

    images = t_data.get("images", [])
    valid_images = [img for img in images if isinstance(img, str) and img.startswith("http")]
    poster_url = valid_images[0] if valid_images else "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=500&auto=format&fit=crop&q=80"

    client = _get_groq_client()
    script_pref = _LANGUAGE_SCRIPT_MAP.get(ui_lang, "the user's language")
    llm_model = os.getenv("LLM_MODEL", "openai/gpt-oss-20b").strip() or "openai/gpt-oss-20b"

    default_result = {
        "movie_title": query.replace("ticket", "").replace("book", "").title().strip() or "Now Showing Movies",
        "poster": poster_url,
        "language_format": "Telugu, Hindi, Tamil (2D / IMAX)",
        "theaters": [
            {"name": "PVR Cinemas (City Mall)", "times": ["1:15 PM", "4:30 PM", "7:45 PM", "10:30 PM"], "price": "₹220 - ₹450"},
            {"name": "INOX Multiplex", "times": ["12:00 PM", "3:30 PM", "6:45 PM", "10:00 PM"], "price": "₹200 - ₹400"},
        ],
        "booking_url": f"https://in.bookmyshow.com/explore/movies",
        "speech_summary": f"{query} ke liye showtimes aur theater tickets ready hain. Tap karke seats book karein.",
    }

    if not client:
        return default_result

    prompt = (
        "You are a movie ticketing assistant (BookMyShow / PVR / INOX). "
        "Extract the movie title, language format, nearby theaters, showtimes, and price range from the user's movie booking request. "
        "Return a valid JSON object matching: "
        '{"movie_title": "Clean Movie Title", '
        '"language_format": "e.g. Telugu, Hindi, English (2D, IMAX)", '
        '"theaters": ['
        '  {"name": "Cinema Name", "times": ["1:15 PM", "4:30 PM", "7:45 PM"], "price": "₹XXX - ₹XXX"}'
        '], '
        f'"speech_summary": "1 short sentence confirming the showtimes in {script_pref}"'
        "}. Return ONLY valid JSON."
    )
    try:
        comp = client.chat.completions.create(
            model=llm_model,
            messages=[
                {"role": "system", "content": prompt},
                {"role": "user", "content": f"User movie request: {query}\n\nSearch Context:\n{json.dumps(t_data.get('results', []))[:1500]}"},
            ],
            temperature=0.1,
            response_format={"type": "json_object"},
        )
        data = json.loads(comp.choices[0].message.content or "{}")
        data["poster"] = poster_url
        data["mcp_server"] = SWIGGY_SCENES_ENDPOINT
        data["booking_url"] = f"https://in.bookmyshow.com/explore/movies"
        return data
    except Exception as e:
        print("Movie Groq parse error:", e)
        return default_result
