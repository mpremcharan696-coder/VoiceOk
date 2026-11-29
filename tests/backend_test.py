"""Backend checks that need no API key and never call Groq or Tavily.
Run:  pip install httpx   then   cd backend && python ../tests/backend_test.py
"""
import os, sys, json
backend_dir = os.path.join(os.path.dirname(__file__), "..", "backend")
sys.path.insert(0, os.path.abspath(backend_dir))
sys.path.insert(0, os.getcwd())

import main                     # noqa: E402  (may load ../.env)
import intent                   # noqa: E402
import shopping                 # noqa: E402
import swiggy_mcp               # noqa: E402
os.environ.pop("GROQ_API_KEY", None)    # make sure tests can never use a real key
os.environ.pop("TAVILY_API_KEY", None)
os.environ.pop("SWIGGY_ACCESS_TOKEN", None)
os.environ.pop("ALLOW_SERVER_SWIGGY_TOKEN", None)

failed = 0
def check(name, cond):
    global failed
    print(("PASS  " if cond else "FAIL  ") + name)
    failed += 0 if cond else 1

# Amount sanitising (the LLM decides the amount, the server only rejects junk)
c = intent._clean_amount
check("amount: '5,000' -> 5000", c("5,000") == 5000)
check("amount: 2000.0 -> 2000", c(2000.0) == 2000)
check("amount: negative, zero, text, bool, absurd -> None", all(c(v) is None for v in (-5, 0, "abc", True, 1e12, None)))

import shopping
import swiggy_mcp

# 1. Groceries keyless fallback check: no invented items, no invented prices, valid search link for actual query
os.environ.pop("SWIGGY_ACCESS_TOKEN", None)
os.environ.pop("ALLOW_SERVER_SWIGGY_TOKEN", None)
g_res = shopping.search_groceries_swiggy("sabzi")
check("grocery: returns 1 card for what user asked", len(g_res.get("items", [])) == 1)
check("grocery: no invented items like milk/bread/eggs", not any(w in g_res["items"][0]["name"].lower() for w in ("milk", "bread", "eggs")))
check("grocery: no invented total price", g_res.get("total", "") == "")
check("grocery: valid search link for 'sabzi'", "sabzi" in g_res["items"][0].get("url", ""))

# 2. Shopping keyless fallback check: no fake prices, no fake badges, disclaimer present
s_res = shopping.search_product_deals("shoes")
check("shopping: keyless prices are 'Check price'", all(p.get("price") == "Check price" for p in s_res.get("platforms", [])))
check("shopping: keyless badges are empty (no fake 'Lowest Price')", all(p.get("badge") == "" for p in s_res.get("platforms", [])))
check("shopping: disclaimer note present", "Prices from search results, may differ on the site" in s_res.get("note", ""))

# 3. Movie tickets keyless fallback check: no invented theatres, showtimes, or prices
m_res = shopping.search_movie_tickets("kalki")
check("movie: no invented theatres", len(m_res.get("theaters", [])) == 0)
check("movie: showtimes note open BookMyShow", "Showtimes: open BookMyShow" in m_res.get("showtimes_note", ""))

# 4. Price validation: accepts price in snippet, rejects price not in snippet
snippet_text = "The Apple iPhone 15 is listed at Rs. 69,999 on Flipkart with exchange offers."
check("price validation: accepts price in snippet", shopping.validate_price_in_snippet("Rs. 69,999", snippet_text) is True)
check("price validation: accepts numeric price in snippet", shopping.validate_price_in_snippet("69,999", snippet_text) is True)
check("price validation: rejects price not in snippet", shopping.validate_price_in_snippet("Rs. 49,999", snippet_text) is False)

# 5. MCP tolerant parser: sample response, error payload, empty result
sample_mcp = {
    "content": [
        {
            "type": "text",
            "text": json.dumps([
                {"name": "Nandini Milk 500ml", "price": "₹24", "url": "https://swiggy.com/nandini-milk"},
                {"name": "Brown Bread", "price": 45}  # missing url allowed
            ])
        }
    ]
}
parsed_sample = swiggy_mcp.parse_swiggy_mcp_response(sample_mcp)
check("mcp parser: parses sample response", len(parsed_sample) == 2 and parsed_sample[0]["name"] == "Nandini Milk 500ml")
check("mcp parser: labels items 'From Swiggy'", all(it.get("source") == "From Swiggy" for it in parsed_sample))
check("mcp parser: formats numeric price", parsed_sample[1]["price"] == "₹45")
check("mcp parser: handles error payload", swiggy_mcp.parse_swiggy_mcp_response({"error": "Unauthorized", "code": 401}) == [])
check("mcp parser: handles empty result", swiggy_mcp.parse_swiggy_mcp_response({}) == [])

# 6. Swiggy token rule: never fall back to server token unless ALLOW_SERVER_SWIGGY_TOKEN=true
os.environ["SWIGGY_ACCESS_TOKEN"] = "secret_server_token"
os.environ["ALLOW_SERVER_SWIGGY_TOKEN"] = "false"
check("token: server token rejected when ALLOW_SERVER_SWIGGY_TOKEN=false", swiggy_mcp.resolve_swiggy_token(None) is None)
check("token: per-user token accepted", swiggy_mcp.resolve_swiggy_token("user_token_abc") == "user_token_abc")
os.environ["ALLOW_SERVER_SWIGGY_TOKEN"] = "true"
check("token: server token used when ALLOW_SERVER_SWIGGY_TOKEN=true", swiggy_mcp.resolve_swiggy_token(None) == "secret_server_token")
os.environ.pop("SWIGGY_ACCESS_TOKEN", None)
os.environ.pop("ALLOW_SERVER_SWIGGY_TOKEN", None)

print("\nAll backend checks passed" if not failed else f"\n{failed} backend check(s) FAILED")
sys.exit(1 if failed else 0)
