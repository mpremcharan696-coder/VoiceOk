#!/usr/bin/env bash
# Usage: bash tests/smoke_test.sh [BASE_URL]   (backend must be running)
set -euo pipefail
BASE_URL="${1:-http://localhost:8000}"
post() { curl -s -X POST "${BASE_URL}$1" -H "Content-Type: application/json" -d "$2"; }

echo "Checking /health..."
health=$(curl -sf "${BASE_URL}/health")
echo "$health" | grep -q '"status":"ok"'
smart=no; echo "$health" | grep -q '"smart_mode":true' && smart=yes
echo "  smart mode: $smart"

echo "Checking /understand..."
resp=$(post /understand '{"text":"Ramesh ko paanch sau rupaye bhejo","lang":"hi-IN"}')
if [ "$smart" = yes ]; then
  echo "$resp" | grep -q '"intent":"upi"'
else
  # With no key the server says "unavailable" and the app falls back to its local matcher.
  echo "$resp" | grep -q '"source":"unavailable"'
fi

echo "Checking /ask (labelled demo data)..."
curl -sf "${BASE_URL}/ask?q=dam+levels" | grep -q 'Demo data'

echo "Checking that oversized bodies are rejected..."
PY_CMD="python3"
command -v python3 >/dev/null 2>&1 || PY_CMD="python"
code=$($PY_CMD -c 'print("{\"text\":\"" + "a"*40000 + "\"}")' | curl -s -o /dev/null -w "%{http_code}" -X POST "${BASE_URL}/understand" -H "Content-Type: application/json" -d @-)
[ "$code" = "413" ]

echo "Smoke tests passed."
