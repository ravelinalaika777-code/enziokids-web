// Firebase Realtime Database Live Cloud Sync (REST API + SSE EventSource)
// - Zero SDK bloat, zero 1 MB document limit (supports chunked snapshots up to 256 MB)
// - Immune to Firebase invalid key characters (".", "#", "$", "/", "[", "]") by storing JSON chunks
// - Real-time <1s cross-device sync via lightweight SSE stream on /meta.json + polling fallback

const FB_CFG_KEY = 'enziokids_firebase_sync_cfg_v1';
const CLIENT_ID_KEY = 'enziokids_sync_client_id_v1';
const CHUNK_SIZE = 1_500_000; // 1.5 MB per chunk (well below Firebase 10 MB string limit)

export const DEFAULT_FIREBASE_SYNC_CONFIG = {
  databaseUrl: 'https://enziokids-admin-default-rtdb.asia-southeast1.firebasedatabase.app',
  authToken: '',
  nodePath: 'enziokids_admin',
  autoSync: true
};

export function getSyncClientId() {
  try {
    let id = sessionStorage.getItem(CLIENT_ID_KEY);
    if (!id) {
      id = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(CLIENT_ID_KEY, id);
    }
    return id;
  } catch (_) {
    return `dev_${Date.now().toString(36)}`;
  }
}

export function normalizeFirebaseUrl(rawUrl) {
  let u = String(rawUrl || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) {
    u = `https://${u}`;
  }
  u = u.replace(/\.json(\?.*)?$/i, '').replace(/\/+$/, '');
  return u;
}

export function normalizeNodePath(rawPath) {
  const cleaned = String(rawPath || 'enziokids_admin')
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/[.#$\[\]]/g, '_');
  return cleaned || 'enziokids_admin';
}

export function getFirebaseSyncConfig() {
  try {
    const raw = localStorage.getItem(FB_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.manuallyDisconnected) {
        return { ...DEFAULT_FIREBASE_SYNC_CONFIG, databaseUrl: '', manuallyDisconnected: true };
      }
      return {
        ...DEFAULT_FIREBASE_SYNC_CONFIG,
        ...parsed,
        databaseUrl: normalizeFirebaseUrl(parsed?.databaseUrl) || DEFAULT_FIREBASE_SYNC_CONFIG.databaseUrl
      };
    }
  } catch (_) {}
  return { ...DEFAULT_FIREBASE_SYNC_CONFIG };
}

export function saveFirebaseSyncConfig(cfg) {
  const merged = {
    ...DEFAULT_FIREBASE_SYNC_CONFIG,
    ...cfg,
    databaseUrl: normalizeFirebaseUrl(cfg?.databaseUrl),
    nodePath: normalizeNodePath(cfg?.nodePath),
    authToken: String(cfg?.authToken || '').trim(),
    manuallyDisconnected: false
  };
  try {
    localStorage.setItem(FB_CFG_KEY, JSON.stringify(merged));
  } catch (_) {}
  return merged;
}

export function clearFirebaseSyncConfig() {
  const disconnected = { ...DEFAULT_FIREBASE_SYNC_CONFIG, databaseUrl: '', manuallyDisconnected: true };
  try {
    localStorage.setItem(FB_CFG_KEY, JSON.stringify(disconnected));
  } catch (_) {}
  return disconnected;
}

function buildEndpoint(cfg, subPath) {
  const base = normalizeFirebaseUrl(cfg?.databaseUrl);
  const node = normalizeNodePath(cfg?.nodePath);
  if (!base) return '';
  const cleanSub = String(subPath || '').replace(/^\/+/, '');
  const auth = String(cfg?.authToken || '').trim();
  const qs = auth ? `?auth=${encodeURIComponent(auth)}` : '';
  return `${base}/${node}/${cleanSub}.json${qs}`;
}

function utf8ToBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToUtf8(str) {
  let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Generates a 1-click Auto-Connect URL (#fbsync=...) so other laptops/phones connect instantly.
 */
export function buildFirebaseShareUrl(cfg) {
  const url = normalizeFirebaseUrl(cfg?.databaseUrl);
  if (!url) return '';
  const payload = {
    databaseUrl: url,
    authToken: String(cfg?.authToken || '').trim(),
    nodePath: normalizeNodePath(cfg?.nodePath),
    autoSync: cfg?.autoSync !== false
  };
  const baseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://ravelinalaika777-code.github.io/enziokids-web/';
  return `${baseUrl}#fbsync=${utf8ToBase64Url(JSON.stringify(payload))}`;
}

export function consumeFirebaseShareFromHash() {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash || '';
  if (!hash.startsWith('#fbsync=')) return null;
  try {
    const encoded = hash.slice('#fbsync='.length);
    const parsed = JSON.parse(base64UrlToUtf8(encoded));
    if (parsed?.databaseUrl) {
      const saved = saveFirebaseSyncConfig(parsed);
      try {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      } catch (_) {}
      return saved;
    }
  } catch (_) {}
  return null;
}

function friendlyFirebaseError(status, bodyText) {
  const low = String(bodyText || '').toLowerCase();
  if (status === 401 || low.includes('permission denied')) {
    return 'Akses ditolak (Permission Denied). Di Firebase Console → Realtime Database → tab Rules, ubah ".read": true dan ".write": true lalu klik Publish.';
  }
  if (status === 404 || low.includes('not found')) {
    return 'URL Firebase Realtime Database tidak ditemukan. Pastikan URL diakhiri .firebasedatabase.app atau .firebaseio.com.';
  }
  return bodyText || `HTTP ${status}`;
}

export async function testFirebaseConnection(cfg) {
  const base = normalizeFirebaseUrl(cfg?.databaseUrl);
  if (!base) {
    return { ok: false, error: 'Masukkan URL Firebase Realtime Database terlebih dahulu.' };
  }
  try {
    // 1. Test READ on meta
    const metaUrl = buildEndpoint(cfg, 'meta');
    const rRes = await fetch(metaUrl, { cache: 'no-store' });
    if (!rRes.ok) {
      const txt = await rRes.text().catch(() => '');
      return { ok: false, error: friendlyFirebaseError(rRes.status, txt) };
    }
    const meta = await rRes.json().catch(() => null);

    // 2. Test WRITE on _ping
    const pingUrl = buildEndpoint(cfg, '_ping');
    const wRes = await fetch(pingUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, at: new Date().toISOString() })
    });
    if (!wRes.ok) {
      const txt = await wRes.text().catch(() => '');
      return { ok: false, error: friendlyFirebaseError(wRes.status, txt) };
    }

    return {
      ok: true,
      hasExistingData: Boolean(meta && (meta.rev || meta.updatedAt)),
      lastUpdatedAt: meta?.updatedAt || null,
      sizeBytes: meta?.sizeBytes || 0
    };
  } catch (err) {
    return {
      ok: false,
      error: `Gagal menghubungi Firebase: ${err?.message || 'Periksa URL & koneksi internet'}`
    };
  }
}

export async function checkFirebaseRemoteMeta(cfg) {
  const url = buildEndpoint(cfg, 'meta');
  if (!url) return { ok: false, notConfigured: true };
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return { ok: false };
    const meta = await res.json();
    return { ok: true, meta: meta || null };
  } catch (_) {
    return { ok: false };
  }
}

export async function pullDbFromFirebase(cfg) {
  const snapUrl = buildEndpoint(cfg, 'snapshot');
  if (!snapUrl) {
    return { ok: false, notConfigured: true, error: 'URL Firebase belum diatur.' };
  }
  try {
    const res = await fetch(snapUrl, { cache: 'no-store' });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      return { ok: false, error: friendlyFirebaseError(res.status, txt) };
    }
    const snap = await res.json();
    if (!snap) {
      return { ok: true, empty: true, rev: null, data: null };
    }
    let rawJson = '';
    if (Array.isArray(snap.chunks)) {
      rawJson = snap.chunks.join('');
    } else if (typeof snap.json === 'string') {
      rawJson = snap.json;
    } else if (snap.channels && snap.hppByChannel) {
      return { ok: true, empty: false, rev: snap.rev || snap.updatedAt || null, data: snap };
    } else {
      return { ok: true, empty: true, rev: null, data: null };
    }
    const parsed = JSON.parse(rawJson);
    return {
      ok: true,
      empty: false,
      rev: snap.rev || snap.updatedAt || null,
      updatedAt: snap.updatedAt || null,
      data: parsed
    };
  } catch (err) {
    return { ok: false, error: err?.message || 'Gagal membaca data dari Firebase' };
  }
}

export async function pushDbToFirebase(cfg, dbPayload) {
  const snapUrl = buildEndpoint(cfg, 'snapshot');
  const metaUrl = buildEndpoint(cfg, 'meta');
  if (!snapUrl || !metaUrl) {
    return { ok: false, notConfigured: true, error: 'URL Firebase belum diatur.' };
  }
  try {
    const jsonStr = JSON.stringify(dbPayload);
    const chunks = [];
    for (let i = 0; i < jsonStr.length; i += CHUNK_SIZE) {
      chunks.push(jsonStr.slice(i, i + CHUNK_SIZE));
    }
    const nowIso = new Date().toISOString();
    const rev = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const clientId = getSyncClientId();

    const snapBody = {
      version: 1,
      rev,
      updatedAt: nowIso,
      clientId,
      sizeBytes: jsonStr.length,
      chunkCount: chunks.length,
      chunks
    };

    const sRes = await fetch(snapUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapBody)
    });
    if (!sRes.ok) {
      const txt = await sRes.text().catch(() => '');
      return { ok: false, error: friendlyFirebaseError(sRes.status, txt) };
    }

    const metaBody = {
      rev,
      updatedAt: nowIso,
      clientId,
      sizeBytes: jsonStr.length,
      chunkCount: chunks.length
    };
    const mRes = await fetch(metaUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(metaBody)
    });
    if (!mRes.ok) {
      const txt = await mRes.text().catch(() => '');
      return { ok: false, error: friendlyFirebaseError(mRes.status, txt) };
    }

    return { ok: true, rev, updatedAt: nowIso, sizeBytes: jsonStr.length };
  } catch (err) {
    return { ok: false, error: err?.message || 'Gagal menyimpan data ke Firebase' };
  }
}

/**
 * Opens a lightweight real-time SSE stream on /meta.json.
 * Fires onRemoteMeta(meta) whenever another device writes a new revision.
 */
export function subscribeFirebaseMeta(cfg, onRemoteMeta) {
  if (typeof window === 'undefined' || typeof window.EventSource === 'undefined') {
    return () => {};
  }
  const url = buildEndpoint(cfg, 'meta');
  if (!url) return () => {};

  const myClientId = getSyncClientId();
  let es = null;
  let closed = false;

  try {
    es = new EventSource(url);
    const handleEvent = (ev) => {
      if (closed || !ev?.data) return;
      try {
        const msg = JSON.parse(ev.data);
        const meta = msg?.data;
        if (meta && meta.rev && meta.clientId !== myClientId) {
          onRemoteMeta(meta);
        }
      } catch (_) {}
    };
    es.addEventListener('put', handleEvent);
    es.addEventListener('patch', handleEvent);
  } catch (_) {}

  return () => {
    closed = true;
    try {
      es?.close();
    } catch (_) {}
  };
}
