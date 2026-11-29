import { LANDING_LANGUAGES } from './landingTranslations';

const keyFor = (base, userId) => (userId ? `${base}_${userId}` : base);
const getItemWithFallback = (base, legacyBase, userId) => {
  return localStorage.getItem(keyFor(base, userId)) || localStorage.getItem(keyFor(legacyBase, userId)) || '';
};

export const DEFAULT_SETTINGS = {
  wakeWord: 'voiceok',
  lang: 'hi-IN',
  uiLang: 'hinglish',
};

export function loadSettings(userId) {
  try {
    const raw = getItemWithFallback('voiceok_personalization', 'jarvis_personalization', userId);
    const loaded = { ...DEFAULT_SETTINGS, ...JSON.parse(raw || '{}') };
    const preferredLang = localStorage.getItem('voiceok_preferred_lang');
    if (preferredLang) {
      loaded.uiLang = preferredLang;
      const match = LANDING_LANGUAGES.find((l) => l.id === preferredLang);
      if (match) loaded.lang = match.voiceCode;
    }
    if (!loaded.wakeWord || loaded.wakeWord.toLowerCase() === 'dost') {
      loaded.wakeWord = 'voiceok';
    }
    return loaded;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings, userId) {
  if (settings?.uiLang) {
    localStorage.setItem('voiceok_preferred_lang', settings.uiLang);
  }
  localStorage.setItem(keyFor('voiceok_personalization', userId), JSON.stringify(settings));
}

export const VALID_TASK_IDS = ['shopping', 'grocery', 'movie', 'upi', 'youtube', 'whatsapp', 'general'];

export function loadHistory(userId) {
  try {
    const raw = getItemWithFallback('voiceok_chat_history', 'jarvis_chat_history', userId);
    const parsed = JSON.parse(raw || '[]');
    return parsed.map((m) => {
      let tid = m.taskId;
      if (!tid || !VALID_TASK_IDS.includes(tid)) {
        tid = VALID_TASK_IDS.includes(m.intent) ? m.intent : 'general';
      }
      return { ...m, taskId: tid };
    });
  } catch {
    return [];
  }
}

export function saveHistory(messages, userId) {
  localStorage.setItem(keyFor('voiceok_chat_history', userId), JSON.stringify(messages.slice(-200)));
}

export function loadMemories(userId) {
  try {
    const raw = getItemWithFallback('voiceok_memories', 'jarvis_memories', userId);
    return JSON.parse(raw || '[]');
  } catch {
    return [];
  }
}

export function saveMemories(memories, userId) {
  localStorage.setItem(keyFor('voiceok_memories', userId), JSON.stringify(memories));
}

export function loadMemorySummary(userId) {
  return getItemWithFallback('voiceok_memory_summary', 'jarvis_memory_summary', userId);
}

export function saveMemorySummary(summary, userId) {
  localStorage.setItem(keyFor('voiceok_memory_summary', userId), summary || '');
}

export function findMemoryPhone(name, memories) {
  if (!name) return null;
  const lower = name.toLowerCase();
  return memories.find((m) => m.label.toLowerCase() === lower) || null;
}

export function findMemoryContacts(name, memories) {
  if (!name) return [];
  const lower = name.toLowerCase();
  return memories.filter((m) => m.label.toLowerCase().includes(lower));
}

export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function mergeContacts(existing, incoming) {
  const seen = new Set(existing.map((m) => `${m.label.toLowerCase()}:${normalizePhone(m.phone)}`));
  const next = [...existing];
  for (const item of incoming) {
    const phone = normalizePhone(item.phone);
    const label = (item.label || '').trim();
    if (!label || phone.length < 7) continue;
    const key = `${label.toLowerCase()}:${phone}`;
    if (!seen.has(key)) {
      seen.add(key);
      next.push({ id: `${Date.now()}-${Math.random()}`, label, phone });
    }
  }
  return next;
}

export function parseContactsText(content) {
  const results = [];
  if (content.includes('BEGIN:VCARD')) {
    const cards = content.split('BEGIN:VCARD');
    for (const card of cards) {
      const fn = card.match(/FN[^:]*:([^\r\n]+)/i)?.[1]?.trim();
      const tel = card.match(/TEL[^:]*:([^\r\n]+)/i)?.[1]?.trim();
      if (fn && tel) results.push({ label: fn, phone: tel });
    }
  } else {
    for (const line of content.split(/\r?\n/)) {
      const parts = line.split(',').map((s) => s.trim());
      if (parts.length >= 2 && /\d{7,}/.test(parts[1])) {
        results.push({ label: parts[0], phone: parts[1] });
      }
    }
  }
  return results;
}

/**
 * Extracts a phone number + label from phrases like:
 * "812239546 this is my son ph no" or "ramesh phone no 812239546"
 */
export function extractPhoneMemory(text) {
  const digits = text.replace(/\s+/g, '').match(/(\d{9,12})/);
  if (!digits) return null;
  const phone = digits[1];
  const lower = text.toLowerCase();

  let label = null;
  const myMatch = lower.match(/\bmy\s+(son|daughter|mom|mother|dad|father|brother|sister|wife|husband|friend)\b/);
  if (myMatch) {
    label = myMatch[1];
  } else {
    const nameMatch = lower.match(/\b([a-z]{3,15})\s+(?:ka\s+)?(?:ph\s*no|phone\s*no|phone|number|mobile)\b/);
    if (nameMatch && !['this', 'that', 'mera', 'meri', 'mere'].includes(nameMatch[1])) {
      label = nameMatch[1];
    }
  }
  return label ? { label: label.charAt(0).toUpperCase() + label.slice(1), phone } : { label: null, phone };
}

