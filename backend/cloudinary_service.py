import os
import time
import uuid
import base64
import hashlib
import json
import urllib.parse
from pathlib import Path
from typing import Optional
from urllib.request import Request as UrlRequest, urlopen

MEDIA_DIR = Path(__file__).resolve().parent / "static_media"
MEDIA_DIR.mkdir(parents=True, exist_ok=True)


def upload_to_cloudinary(image_data: str) -> dict:
    """
    Uploads a base64 image or data URL to Cloudinary.
    Falls back gracefully to static media URL if Cloudinary is not configured or fails.
    """
    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME", "").strip()
    api_key = os.getenv("CLOUDINARY_API_KEY", "").strip()
    api_secret = os.getenv("CLOUDINARY_API_SECRET", "").strip()
    upload_preset = os.getenv("CLOUDINARY_UPLOAD_PRESET", "").strip()

    # If Cloudinary credentials exist, upload to Cloudinary API
    if cloud_name:
        try:
            url = f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload"
            timestamp = str(int(time.time()))

            payload = {"file": image_data}
            if upload_preset:
                payload["upload_preset"] = upload_preset
            elif api_key and api_secret:
                payload["api_key"] = api_key
                payload["timestamp"] = timestamp
                to_sign = f"timestamp={timestamp}{api_secret}"
                payload["signature"] = hashlib.sha1(to_sign.encode("utf-8")).hexdigest()

            data_bytes = urllib.parse.urlencode(payload).encode("utf-8")
            req = UrlRequest(url, data=data_bytes, headers={"Content-Type": "application/x-www-form-urlencoded"}, method="POST")
            with urlopen(req, timeout=15) as resp:
                result = json.loads(resp.read().decode("utf-8"))
                secure_url = result.get("secure_url") or result.get("url")
                if secure_url:
                    return {
                        "url": secure_url,
                        "public_id": result.get("public_id"),
                        "provider": "cloudinary",
                    }
        except Exception as e:
            print("Cloudinary direct upload notice:", e)

    # Local storage fallback so sharing always succeeds reliably
    try:
        clean_data = image_data
        ext = "jpg"
        if "," in image_data:
            header, clean_data = image_data.split(",", 1)
            if "png" in header:
                ext = "png"
            elif "webp" in header:
                ext = "webp"

        raw_bytes = base64.b64decode(clean_data)
        filename = f"media_{uuid.uuid4().hex[:10]}.{ext}"
        filepath = MEDIA_DIR / filename
        filepath.write_bytes(raw_bytes)

        backend_url = os.getenv("BACKEND_URL", "http://localhost:8000").rstrip("/")
        hosted_url = f"{backend_url}/media/{filename}"
        return {
            "url": hosted_url,
            "filename": filename,
            "provider": "local_hosted",
        }
    except Exception as e:
        return {
            "url": image_data,
            "provider": "inline_data",
            "error": str(e),
        }
