#!/usr/bin/env bash
set -euo pipefail

if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  if git log -p | grep -iE "(\bsk-[a-zA-Z0-9_-]{20,}|\bgsk_[a-zA-Z0-9_-]{20,}|api_key\s*=\s*['\"][^'\"]{15,})"; then
    echo "ERROR: Potential secret found in git history!"
    exit 1
  fi
fi

echo "Secret scan passed: 0 matches."

