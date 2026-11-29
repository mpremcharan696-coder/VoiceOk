#!/usr/bin/env python3
"""Cross-platform secret scan to verify no API keys or private credentials exist in git history or tracked files."""
import re
import subprocess
import sys

def scan_git_history():
    try:
        proc = subprocess.run(["git", "log", "-p"], stdout=subprocess.PIPE, text=True, errors="ignore")
        if proc.returncode != 0:
            print("Error running git log")
            return 1
        
        pattern = re.compile(r"(\bsk-[a-zA-Z0-9_-]{20,}|\bgsk_[a-zA-Z0-9_-]{20,}|api_key\s*=\s*['\"][^'\"]{15,})", re.IGNORECASE)
        matches = pattern.findall(proc.stdout)
        if matches:
            print(f"ERROR: {len(matches)} potential secret(s) found in git history!")
            for m in matches[:5]:
                print(f"  - {m}")
            return 1
        print("Secret scan passed: 0 matches in git history.")
        return 0
    except Exception as e:
        print(f"Scan error: {e}")
        return 1

if __name__ == "__main__":
    sys.exit(scan_git_history())
