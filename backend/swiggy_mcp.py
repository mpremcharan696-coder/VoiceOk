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
    """Calls a tool on a Swiggy MCP server using standard JSON-RPC 2.0 over Streamable HTTP."""
    auth_token = token or SWIGGY_ACCESS_TOKEN or os.getenv("SWIGGY_ACCESS_TOKEN", "").strip()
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
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("result", {})
    except urllib.error.HTTPError as he:
        err_msg = ""
        try:
            err_msg = he.read().decode("utf-8")
        except Exception:
            pass
        return {"error": f"HTTP {he.code}", "detail": err_msg}
    except Exception as e:
        return {"error": str(e)}
