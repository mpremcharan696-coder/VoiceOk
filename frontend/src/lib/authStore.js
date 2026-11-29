const USERS_KEY = 'voiceok_users';
const ACTIVE_KEY = 'voiceok_active_user';

export function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || localStorage.getItem('jarvis_users') || '[]');
  } catch {
    return [];
  }
}

export function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getActiveUser() {
  try {
    const id = localStorage.getItem(ACTIVE_KEY) || localStorage.getItem('jarvis_active_user');
    const users = loadUsers();
    if (id) {
      const found = users.find((u) => u.id === id);
      if (found) return found;
    }
    // If returning user previously registered/logged in, open dashboard directly without asking login
    if (users.length > 0) {
      setActiveUserId(users[0].id);
      return users[0];
    }
    // Seamless hackathon evaluation access: if visiting /dashboard, /tasks, or /hub, provide instant guest profile
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase().replace(/\/$/, '') || '/';
      if (p === '/dashboard' || p === '/hub' || p === '/tasks') {
        const demoUser = {
          id: 'user_demo',
          name: 'Bharat User',
          phone: '9876543210',
          email: 'demo@voiceok.in',
          authMethod: 'guest',
        };
        upsertUser(demoUser);
        return demoUser;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function setActiveUserId(userId) {
  if (userId) {
    localStorage.setItem(ACTIVE_KEY, userId);
  } else {
    localStorage.removeItem(ACTIVE_KEY);
  }
}

export function upsertUser(user) {
  const users = loadUsers();
  const idx = users.findIndex((u) => u.id === user.id || (user.phone && u.phone === user.phone));
  if (idx >= 0) {
    users[idx] = { ...users[idx], ...user };
  } else {
    users.push(user);
  }
  saveUsers(users);
  setActiveUserId(user.id);
  return user;
}

function randomChallenge() {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return arr;
}

/**
 * Attempts WebAuthn Passkey / Phone Lock registration.
 * Falls back cleanly to keyless local profile if unsupported or cancelled.
 */
export async function registerPasskey(userId, displayName) {
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials?.create) {
    return { method: 'fallback', credentialId: null };
  }
  try {
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge: randomChallenge(),
        rp: { name: 'voiceOK Assistant' },
        user: {
          id: new TextEncoder().encode(userId),
          name: displayName || userId,
          displayName: displayName || 'voiceOK User',
        },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { userVerification: 'preferred' },
        timeout: 30000,
      },
    });
    return { method: 'passkey', credentialId: cred?.id || null };
  } catch {
    return { method: 'fallback', credentialId: null };
  }
}

/**
 * Attempts WebAuthn Passkey / Phone Lock login.
 * Falls back cleanly to local user match if unsupported or cancelled.
 */
export async function authenticatePasskey() {
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials?.get) {
    return { ok: false, method: 'fallback' };
  }
  try {
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: randomChallenge(),
        userVerification: 'preferred',
        timeout: 30000,
      },
    });
    return { ok: Boolean(assertion), method: 'passkey', credentialId: assertion?.id || null };
  } catch {
    return { ok: false, method: 'fallback' };
  }
}

