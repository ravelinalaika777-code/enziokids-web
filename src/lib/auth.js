// Authentication helper using SHA-256 hashing (no plaintext passwords stored)

export const DEFAULT_AUTH_CONFIG = {
  username: 'adminmila',
  // SHA-256 of user's updated adminmila credentials
  passwordHash: 'fc94c2f72724b7ef60504378005fcbbe03b57d8684b806fc6d0470d1d83b80af'
};

const AUTH_CFG_KEY = 'enziokids_web_auth_cfg_v1';
const AUTH_SESSION_KEY = 'enziokids_web_session_v1';

// Pure JS SHA-256 fallback in case Web Crypto API is unavailable in non-secure contexts
function sha256Fallback(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;
  const hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;
  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export async function hashCredentials(username, password) {
  const normalized = `${String(username || '').trim().toLowerCase()}:${String(password || '')}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(normalized);
    const buf = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return sha256Fallback(unescape(encodeURIComponent(normalized)));
}

export function getStoredAuthConfig() {
  try {
    const raw = localStorage.getItem(AUTH_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.username && parsed?.passwordHash) return parsed;
    }
  } catch (_) {}
  return DEFAULT_AUTH_CONFIG;
}

export function saveAuthConfig(cfg) {
  try {
    localStorage.setItem(AUTH_CFG_KEY, JSON.stringify(cfg));
  } catch (_) {}
}

export async function verifyLogin(username, password, dbAuthOverride) {
  const activeCfg = dbAuthOverride?.username && dbAuthOverride?.passwordHash
    ? dbAuthOverride
    : getStoredAuthConfig();
  const cleanUser = String(username || '').trim().toLowerCase();
  if (cleanUser !== activeCfg.username.toLowerCase()) return false;
  const candidateHash = await hashCredentials(cleanUser, password);
  return candidateHash === activeCfg.passwordHash;
}

export function getSavedSession() {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_KEY) || localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (s?.username && s?.loggedInAt) return s;
  } catch (_) {}
  return null;
}

export function saveSession(username, remember) {
  const payload = JSON.stringify({
    username: String(username || '').trim(),
    loggedInAt: new Date().toISOString()
  });
  try {
    sessionStorage.setItem(AUTH_SESSION_KEY, payload);
    if (remember) {
      localStorage.setItem(AUTH_SESSION_KEY, payload);
    } else {
      localStorage.removeItem(AUTH_SESSION_KEY);
    }
  } catch (_) {}
}

export function clearSession() {
  try {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(AUTH_SESSION_KEY);
  } catch (_) {}
}
