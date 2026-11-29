"""Backend checks that need no API key and never call Groq or Tavily.
Run:  pip install httpx   then   cd backend && python ../tests/backend_test.py
"""
import os, sys, json
backend_dir = os.path.join(os.path.dirname(__file__), "..", "backend")
sys.path.insert(0, os.path.abspath(backend_dir))
sys.path.insert(0, os.getcwd())

import main                     # noqa: E402  (may load ../.env)
import intent                   # noqa: E402
os.environ.pop("GROQ_API_KEY", None)    # make sure tests can never use a real key
os.environ.pop("TAVILY_API_KEY", None)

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

print("\nAll backend checks passed" if not failed else f"\n{failed} backend check(s) FAILED")
sys.exit(1 if failed else 0)
