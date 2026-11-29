from slowapi import Limiter
from slowapi.util import get_remote_address

# Per-IP rate limiter: 10 requests/minute by default on endpoints
limiter = Limiter(key_func=get_remote_address)

