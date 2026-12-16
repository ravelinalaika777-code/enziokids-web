// GitHub Private Repository Cloud Auto-Sync via GitHub Contents REST API

const SYNC_CFG_KEY = 'enziokids_github_sync_cfg_v1';

export const DEFAULT_GITHUB_SYNC_CONFIG = {
  owner: 'ravelinalaika777-code',
  repo: 'enziokids-admin',
  branch: 'main',
  path: 'data/enziokids_db.json',
  token: '',
  autoSync: true
};

export function getGitHubSyncConfig() {
  try {
    const raw = localStorage.getItem(SYNC_CFG_KEY);
    if (raw) {
      return { ...DEFAULT_GITHUB_SYNC_CONFIG, ...JSON.parse(raw) };
    }
  } catch (_) {}
  return { ...DEFAULT_GITHUB_SYNC_CONFIG };
}

export function saveGitHubSyncConfig(cfg) {
  try {
    const merged = { ...DEFAULT_GITHUB_SYNC_CONFIG, ...cfg };
    localStorage.setItem(SYNC_CFG_KEY, JSON.stringify(merged));
    return merged;
  } catch (_) {
    return cfg;
  }
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUtf8(b64) {
  const clean = String(b64 || '').replace(/\n/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function base64UrlEncode(str) {
  return utf8ToBase64(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(str) {
  let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  return base64ToUtf8(b64);
}

/**
 * Generates a private 1-click Auto-Connect URL using a URL hash fragment (#ghsync=...).
 * Hash fragments are processed only inside the browser and are never sent to web servers.
 */
export function buildShareAutoConnectUrl(cfg) {
  if (!cfg?.token?.trim()) return '';
  const payload = {
    owner: cfg.owner?.trim() || DEFAULT_GITHUB_SYNC_CONFIG.owner,
    repo: cfg.repo?.trim() || DEFAULT_GITHUB_SYNC_CONFIG.repo,
    branch: cfg.branch?.trim() || DEFAULT_GITHUB_SYNC_CONFIG.branch,
    path: cfg.path?.trim() || DEFAULT_GITHUB_SYNC_CONFIG.path,
    token: cfg.token.trim(),
    autoSync: cfg.autoSync !== false
  };
  const baseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://ravelinalaika777-code.github.io/enziokids-web/';
  return `${baseUrl}#ghsync=${base64UrlEncode(JSON.stringify(payload))}`;
}

/**
 * Checks if the current URL contains #ghsync=... from a shared auto-connect link.
 * Saves the config to localStorage and strips the hash from the URL bar immediately.
 */
export function consumeShareAutoConnectFromHash() {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash || '';
  if (!hash.startsWith('#ghsync=')) return null;
  try {
    const encoded = hash.slice('#ghsync='.length);
    const parsed = JSON.parse(base64UrlDecode(encoded));
    if (parsed?.token && parsed?.owner && parsed?.repo) {
      const saved = saveGitHubSyncConfig(parsed);
      try {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      } catch (_) {}
      return saved;
    }
  } catch (_) {}
  return null;
}

function apiHeaders(token) {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json'
  };
}

function contentUrl(cfg) {
  const owner = encodeURIComponent(cfg.owner.trim());
  const repo = encodeURIComponent(cfg.repo.trim());
  const path = cfg.path
    .trim()
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
}

export async function testGitHubConnection(cfg) {
  if (!cfg?.token?.trim()) {
    return { ok: false, error: 'Token GitHub belum diisi.' };
  }
  const owner = encodeURIComponent(cfg.owner.trim());
  const repo = encodeURIComponent(cfg.repo.trim());
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers: apiHeaders(cfg.token)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return { ok: false, error: err.message || `HTTP ${res.status}` };
  }
  const info = await res.json();
  return {
    ok: true,
    fullName: info.full_name,
    isPrivate: Boolean(info.private),
    canPush: Boolean(info.permissions?.push)
  };
}

/**
 * Lightweight check of the latest commit SHA for the DB file to detect updates from other devices.
 */
export async function checkRemoteDbSha(cfg) {
  if (!cfg?.token?.trim()) return { ok: false, notConfigured: true };
  const owner = encodeURIComponent(cfg.owner.trim());
  const repo = encodeURIComponent(cfg.repo.trim());
  const url = `https://api.github.com/repos/${owner}/${repo}/commits?path=${encodeURIComponent(
    cfg.path.trim()
  )}&sha=${encodeURIComponent(cfg.branch || 'main')}&per_page=1&t=${Date.now()}`;
  const res = await fetch(url, {
    headers: apiHeaders(cfg.token),
    cache: 'no-store'
  });
  if (!res.ok) return { ok: false };
  const arr = await res.json();
  const latestCommitSha = Array.isArray(arr) && arr[0]?.sha ? arr[0].sha : null;
  return { ok: true, commitSha: latestCommitSha };
}

async function getRemoteFileShaViaDir(cfg) {
  const owner = encodeURIComponent(cfg.owner.trim());
  const repo = encodeURIComponent(cfg.repo.trim());
  const branch = encodeURIComponent(cfg.branch || 'main');
  const fullPath = cfg.path.trim().replace(/^\/+/, '');
  const parts = fullPath.split('/');
  const fileName = parts.pop();
  const dirPath = parts.map((seg) => encodeURIComponent(seg)).join('/');
  const dirUrl = dirPath
    ? `https://api.github.com/repos/${owner}/${repo}/contents/${dirPath}?ref=${branch}&t=${Date.now()}`
    : `https://api.github.com/repos/${owner}/${repo}/contents?ref=${branch}&t=${Date.now()}`;
  const res = await fetch(dirUrl, { headers: apiHeaders(cfg.token), cache: 'no-store' });
  if (!res.ok) return null;
  const items = await res.json();
  if (!Array.isArray(items)) return null;
  const match = items.find((it) => it?.name === fileName || it?.path === fullPath);
  return match?.sha || null;
}

export async function pullDbFromGitHub(cfg) {
  if (!cfg?.token?.trim()) {
    return { ok: false, notConfigured: true, error: 'Token GitHub belum diatur.' };
  }
  const owner = encodeURIComponent(cfg.owner.trim());
  const repo = encodeURIComponent(cfg.repo.trim());
  const url = `${contentUrl(cfg)}?ref=${encodeURIComponent(cfg.branch || 'main')}&t=${Date.now()}`;
  const res = await fetch(url, {
    headers: apiHeaders(cfg.token),
    cache: 'no-store'
  });
  if (res.status === 404) {
    return { ok: true, empty: true, sha: null, data: null };
  }

  let fileSha = null;
  let rawText = '';

  if (res.ok) {
    const json = await res.json();
    fileSha = json.sha || null;
    if (json.content) {
      rawText = base64ToUtf8(json.content);
    }
  } else if (res.status === 403) {
    // GitHub Contents API returns 403 when file > 1 MB; resolve SHA via parent directory listing
    fileSha = await getRemoteFileShaViaDir(cfg);
    if (!fileSha) {
      const err = await res.json().catch(() => ({}));
      return { ok: false, error: err.message || `HTTP ${res.status}` };
    }
  } else {
    const err = await res.json().catch(() => ({}));
    return { ok: false, error: err.message || `HTTP ${res.status}` };
  }

  if (!rawText && fileSha) {
    // Download full blob via Git Blobs API (supports files up to 100 MB)
    const blobRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/blobs/${fileSha}`, {
      headers: apiHeaders(cfg.token),
      cache: 'no-store'
    });
    if (!blobRes.ok) {
      return { ok: false, error: `Gagal mengunduh blob (${blobRes.status})` };
    }
    const blobJson = await blobRes.json();
    rawText = base64ToUtf8(blobJson.content);
  }

  const parsed = JSON.parse(rawText);
  return { ok: true, empty: false, sha: fileSha, data: parsed };
}

export async function pushDbToGitHub(cfg, dbPayload, knownSha = null, commitMsg = null) {
  if (!cfg?.token?.trim()) {
    return { ok: false, notConfigured: true, error: 'Token GitHub belum diatur.' };
  }
  const attemptPut = async (shaToUse) => {
    const body = {
      message: commitMsg || `Auto-sync EnzioKids DB (${new Date().toISOString()})`,
      content: utf8ToBase64(JSON.stringify(dbPayload)),
      branch: cfg.branch || 'main'
    };
    if (shaToUse) body.sha = shaToUse;

    const res = await fetch(contentUrl(cfg), {
      method: 'PUT',
      headers: apiHeaders(cfg.token),
      body: JSON.stringify(body)
    });
    return res;
  };

  let sha = knownSha;
  if (!sha) {
    sha = await getRemoteFileShaViaDir(cfg);
  }

  let res = await attemptPut(sha);
  // Retry once on 409 conflict by fetching fresh SHA from directory listing
  if (res.status === 409) {
    const freshSha = await getRemoteFileShaViaDir(cfg);
    if (freshSha) {
      res = await attemptPut(freshSha);
    }
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return { ok: false, error: err.message || `HTTP ${res.status}` };
  }
  const saved = await res.json();
  return {
    ok: true,
    sha: saved.content?.sha || sha,
    commitSha: saved.commit?.sha || null,
    commitUrl: saved.commit?.html_url || null
  };
}
