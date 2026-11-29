import { useCallback, useEffect, useState } from 'react';
import { matchIntent } from '../lib/intentMatcher';
import { usableServerResult } from '../lib/serverResult';

export function getBackendUrl() {
  let url = '';
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('voiceok_backend_url');
    if (saved && saved.trim() && saved.trim() !== 'voiceok-backend') {
      url = saved.trim();
    }
  }
  if (!url) {
    url = (import.meta.env.VITE_BACKEND_URL || '').trim();
  }
  // Sanitize internal hostnames or missing protocol
  if (!url || url === 'voiceok-backend') {
    if (typeof window !== 'undefined' && window.location.hostname.includes('render.com')) {
      url = 'https://voiceok-backend.onrender.com';
    } else {
      url = import.meta.env.DEV ? 'http://localhost:8000' : 'https://voiceok-backend.onrender.com';
    }
  }
  if (url && !/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  return url.replace(/\/$/, '');
}

export const BACKEND_URL = getBackendUrl();

const HEALTH_TIMEOUT_MS = 5000;
const UNDERSTAND_TIMEOUT_MS = 20000;

export async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// True only when the server is reachable AND has an LLM key configured.
async function checkSmartAvailable() {
  try {
    const url = getBackendUrl();
    const res = await fetchWithTimeout(`${url}/health`, {}, HEALTH_TIMEOUT_MS);
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data && data.smart_mode);
  } catch {
    return false;
  }
}

export function useBackend() {
  const [smartMode, setSmartMode] = useState(false); // starts in local mode until the server proves itself
  const [serverOk, setServerOk] = useState(false);

  useEffect(() => {
    let alive = true;
    checkSmartAvailable().then((ok) => {
      if (!alive) return;
      setServerOk(ok);
      setSmartMode(ok);
    });
    return () => { alive = false; };
  }, []);

  const toggleSmartMode = useCallback(async (next) => {
    if (!next) {
      setSmartMode(false);
      return false;
    }
    const ok = await checkSmartAvailable();
    setServerOk(ok);
    setSmartMode(ok);
    return ok;
  }, []);

  const understand = useCallback(async (text, lang = 'hi-IN', { history = [], memorySummary = '', assistantName = 'voiceOK', uiLang = 'hinglish' } = {}) => {
    const url = getBackendUrl();
    if (url) {
      try {
        const res = await fetchWithTimeout(`${url}/understand`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            lang,
            ui_lang: uiLang,
            history: history.slice(-8).map((m) => ({ role: m.role, text: String(m.text || '').slice(0, 500) })),
            memory_summary: String(memorySummary || '').slice(0, 2000),
            assistant_name: assistantName,
          }),
        }, UNDERSTAND_TIMEOUT_MS);
        if (res.ok) {
          const data = await res.json();
          if (usableServerResult(data)) {
            setServerOk(true);
            setSmartMode(true);
            return { ...data, contacts: [] };
          }
        }
      } catch {
        // timeout or network error: fall through to the local matcher
      }
    }
    return matchIntent(text);
  }, []);

  return {
    backendConfigured: Boolean(getBackendUrl()),
    backendUrl: getBackendUrl(),
    smartMode,
    serverOk,
    toggleSmartMode,
    understand,
  };
}
