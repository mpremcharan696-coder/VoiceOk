import hashlib
import json
import os
import secrets
import urllib.error
import urllib.parse
from urllib.request import Request as UrlRequest, urlopen
from typing import Any

SWIGGY_MCP_BASE = "https://mcp.swiggy.com"
SWIGGY_INSTAMART_ENDPOINT = f"{SWIGGY_MCP_BASE}/im"
SWIGGY_SCENES_ENDPOINT = f"{SWIGGY_MCP_BASE}/scenes"
SWIGGY_FOOD_ENDPOINT = f"{SWIGGY_MCP_BASE}/food"
SWIGGY_DINEOUT_ENDPOINT = f"{SWIGGY_MCP_BASE}/dineout"

SWIGGY_CLIENT_ID = os.getenv("SWIGGY_CLIENT_ID", "swiggy-mcp")
SWIGGY_ACCESS_TOKEN = os.getenv("SWIGGY_ACCESS_TOKEN", "").strip()

# In-memory discovery cache to discover MCP tools once per endpoint
_DISCOVERED_TOOLS: dict[str, Any] = {}


def resolve_swiggy_token(user_token: str | None = None) -> str | None:
    """Accepts a per-user token from the signed-in client.
    Never falls back silently to the shared server token unless env ALLOW_SERVER_SWIGGY_TOKEN=true.
    """
    if user_token and str(user_token).strip():
        return str(user_token).strip()
    allow_server = os.getenv("ALLOW_SERVER_SWIGGY_TOKEN", "false").strip().lower() == "true"
    if allow_server:
        server_token = os.getenv("SWIGGY_ACCESS_TOKEN", "").strip()
        if server_token:
            return server_token
    return None


def list_swiggy_mcp_tools(endpoint: str = SWIGGY_INSTAMART_ENDPOINT, token: str | None = None) -> dict[str, Any]:
    """Calls MCP tools/list once to discover available tools and argument names.
    Logs the shape of the response (never auth tokens).
    """
    global _DISCOVERED_TOOLS
    if endpoint in _DISCOVERED_TOOLS:
        return _DISCOVERED_TOOLS[endpoint]

    auth_token = resolve_swiggy_token(token)
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        "User-Agent": "VoiceOK-Agent/1.0",
    }
    if auth_token:
        headers["Authorization"] = f"Bearer {auth_token}"

    body = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/list",
        "params": {},
    }

    try:
        req = UrlRequest(endpoint, data=json.dumps(body).encode("utf-8"), headers=headers, method="POST")
        with urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            result = data.get("result", {})
            tool_names = [t.get("name") for t in result.get("tools", [])] if isinstance(result, dict) else []
            print(f"[Swiggy MCP Discovery] Endpoint {endpoint} discovered tools: {tool_names}")
            _DISCOVERED_TOOLS[endpoint] = result
            return result
    except Exception as e:
        print(f"[Swiggy MCP Discovery] tools/list error on {endpoint}: {type(e).__name__} {e}")
        return {"error": str(e)}


def discover_product_search_tool(endpoint: str = SWIGGY_INSTAMART_ENDPOINT, token: str | None = None) -> tuple[str, str]:
    """Finds the tool name and argument name for product search from MCP tools/list discovery."""
    tools_data = list_swiggy_mcp_tools(endpoint, token)
    tools = tools_data.get("tools", []) if isinstance(tools_data, dict) else []
    for t in tools:
        if not isinstance(t, dict):
            continue
        name = t.get("name", "")
        if "search" in name.lower() or "product" in name.lower() or "item" in name.lower():
            schema = t.get("inputSchema", {}).get("properties", {})
            arg_name = "query"
            for k in ("query", "q", "search_query", "search_term", "keyword", "item"):
                if k in schema:
                    arg_name = k
                    break
            return name, arg_name
    return "search_products", "query"


def parse_swiggy_mcp_response(res: Any) -> list[dict[str, Any]]:
    """Tolerantly parses MCP tool results into structured product dicts.
    Handles MCP standard content blocks with JSON/text, missing fields, or raw item arrays.
    Returns list of items with name, price, url, qty, and source='From Swiggy'.
    """
    if not res or isinstance(res, (str, int, float, bool)):
        return []

    # If it is an error payload
    if isinstance(res, dict) and "error" in res:
        return []

    candidates: list[dict[str, Any]] = []

    # 1. MCP standard content block: content: [{"type": "text", "text": "..."}]
    if isinstance(res, dict) and "content" in res and isinstance(res["content"], list):
        for c in res["content"]:
            if isinstance(c, dict) and c.get("type") == "text":
                text = str(c.get("text", "")).strip()
                if text.startswith("{") or text.startswith("["):
                    try:
                        parsed = json.loads(text)
                        if isinstance(parsed, list):
                            candidates.extend(parsed)
                        elif isinstance(parsed, dict):
                            for k in ("products", "items", "data", "results"):
                                if k in parsed and isinstance(parsed[k], list):
                                    candidates.extend(parsed[k])
                                    break
                            else:
                                candidates.append(parsed)
                    except Exception:
                        pass

    # 2. Direct dict keys
    if not candidates and isinstance(res, dict):
        for k in ("products", "items", "data", "results"):
            if k in res and isinstance(res[k], list):
                candidates.extend(res[k])
                break

    # 3. If res is directly a list
    if not candidates and isinstance(res, list):
        candidates.extend(res)

    results: list[dict[str, Any]] = []
    for item in candidates:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or item.get("title") or item.get("product_name") or item.get("item_name") or "").strip()
        if not name:
            continue

        raw_price = item.get("price") or item.get("final_price") or item.get("mrp") or item.get("discounted_price")
        price_str = ""
        if raw_price is not None:
            raw_s = str(raw_price).strip()
            if raw_s:
                if raw_s.startswith("₹") or raw_s.lower().startswith("rs"):
                    price_str = raw_s
                else:
                    price_str = f"₹{raw_s}"

        url = str(item.get("url") or item.get("product_url") or item.get("link") or "").strip()
        qty = str(item.get("quantity") or item.get("qty") or item.get("pack_size") or item.get("unit") or "").strip()

        results.append({
            "name": name,
            "price": price_str,
            "url": url,
            "qty": qty,
            "source": "From Swiggy",
        })

    return results


def generate_pkce_pair() -> tuple[str, str]:
    """Generates PKCE code_verifier and code_challenge (RFC 7636 S256)."""
    verifier = secrets.token_urlsafe(32)
    digest = hashlib.sha256(verifier.encode("utf-8")).digest()
    challenge = secrets.token_urlsafe(32)
    challenge = urllib.parse.urlencode({"": digest}).split("=")[-1].replace("+", "-").replace("/", "_").rstrip("=")
    # Standard base64url without padding
    import base64
    challenge = base64.urlsafe_b64encode(digest).decode("utf-8").rstrip("=")
    return verifier, challenge


def get_swiggy_auth_url(redirect_uri: str = "http://localhost:3000/swiggy-callback") -> dict[str, str]:
    """Builds the official Swiggy MCP OAuth 2.1 PKCE authorization URL."""
    verifier, challenge = generate_pkce_pair()
    state = secrets.token_urlsafe(16)
    params = {
        "response_type": "code",
        "client_id": SWIGGY_CLIENT_ID,
        "redirect_uri": redirect_uri,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
        "state": state,
        "scope": "mcp:tools mcp:resources mcp:prompts",
    }
    auth_url = f"{SWIGGY_MCP_BASE}/auth/authorize?{urllib.parse.urlencode(params)}"
    return {
        "auth_url": auth_url,
        "code_verifier": verifier,
        "state": state,
    }


def exchange_swiggy_token(code: str, code_verifier: str, redirect_uri: str = "http://localhost:3000/swiggy-callback") -> dict[str, Any]:
    """Exchanges an authorization code for a Swiggy MCP Bearer token."""
    payload = {
        "grant_type": "authorization_code",
        "code": code,
        "code_verifier": code_verifier,
        "redirect_uri": redirect_uri,
    }
    req = UrlRequest(
        f"{SWIGGY_MCP_BASE}/auth/token",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": "VoiceOK-Agent/1.0"},
        method="POST",
    )
    try:
        with urlopen(req, timeout=12) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except Exception as e:
        return {"error": str(e)}


def call_swiggy_mcp_tool(endpoint: str, tool_name: str, arguments: dict[str, Any], token: str | None = None) -> dict[str, Any]:
    """Calls a tool on a Swiggy MCP server using standard JSON-RPC 2.0 over Streamable HTTP.
    Uses resolve_swiggy_token so shared server tokens are never used unless explicitly allowed.
    Logs the response shape (never tokens).
    """
    auth_token = resolve_swiggy_token(token)
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        "User-Agent": "VoiceOK-Agent/1.0",
    }
    if auth_token:
        headers["Authorization"] = f"Bearer {auth_token}"

    body = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {
            "name": tool_name,
            "arguments": arguments,
        },
    }

    try:
        req = UrlRequest(endpoint, data=json.dumps(body).encode("utf-8"), headers=headers, method="POST")
        with urlopen(req, timeout=12) as resp:
            raw_text = resp.read().decode("utf-8")
            data = json.loads(raw_text)
            # Log shape of real response without auth tokens
            result = data.get("result", {})
            shape = list(result.keys()) if isinstance(result, dict) else type(result).__name__
            print(f"[Swiggy MCP Call] Tool '{tool_name}' returned result shape: {shape}")
            return result
    except urllib.error.HTTPError as he:
        err_msg = ""
        try:
            err_msg = he.read().decode("utf-8")
        except Exception:
            pass
        print(f"[Swiggy MCP Call] HTTP Error {he.code} for tool '{tool_name}': {err_msg[:200]}")
        return {"error": f"HTTP {he.code}", "detail": err_msg}
    except Exception as e:
        print(f"[Swiggy MCP Call] Request error for tool '{tool_name}': {type(e).__name__} {e}")
        return {"error": str(e)}
