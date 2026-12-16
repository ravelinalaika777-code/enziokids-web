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

export async function pullDbFromGitHub(cfg) {
  if (!cfg?.token?.trim()) {
    return { ok: false, notConfigured: true, error: 'Token GitHub belum diatur.' };
  }
  const url = `${contentUrl(cfg)}?ref=${encodeURIComponent(cfg.branch || 'main')}&t=${Date.now()}`;
  const res = await fetch(url, {
    headers: apiHeaders(cfg.token),
    cache: 'no-store'
  });
  if (res.status === 404) {
    return { ok: true, empty: true, sha: null, data: null };
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return { ok: false, error: err.message || `HTTP ${res.status}` };
  }
  const json = await res.json();
  let rawText = '';
  if (json.content) {
    rawText = base64ToUtf8(json.content);
  } else if (json.sha) {
    // Fallback for files > 1 MB using Git Blobs API
    const owner = encodeURIComponent(cfg.owner.trim());
    const repo = encodeURIComponent(cfg.repo.trim());
    const blobRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/blobs/${json.sha}`, {
      headers: apiHeaders(cfg.token)
    });
    if (!blobRes.ok) {
      return { ok: false, error: `Gagal mengunduh blob (${blobRes.status})` };
    }
    const blobJson = await blobRes.json();
    rawText = base64ToUtf8(blobJson.content);
  }
  const parsed = JSON.parse(rawText);
  return { ok: true, empty: false, sha: json.sha, data: parsed };
}

export async function pushDbToGitHub(cfg, dbPayload, knownSha = null, commitMsg = null) {
  if (!cfg?.token?.trim()) {
    return { ok: false, notConfigured: true, error: 'Token GitHub belum diatur.' };
  }
  const attemptPut = async (shaToUse) => {
    const body = {
      message: commitMsg || `Auto-sync EnzioKids DB (${new Date().toISOString()})`,
      content: utf8ToBase64(JSON.stringify(dbPayload, null, 2)),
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
    const check = await fetch(`${contentUrl(cfg)}?ref=${encodeURIComponent(cfg.branch || 'main')}&t=${Date.now()}`, {
      headers: apiHeaders(cfg.token),
      cache: 'no-store'
    });
    if (check.ok) {
      const existing = await check.json();
      sha = existing.sha || null;
    }
  }

  let res = await attemptPut(sha);
  // Retry once on 409 conflict by fetching fresh SHA
  if (res.status === 409) {
    const fresh = await fetch(`${contentUrl(cfg)}?ref=${encodeURIComponent(cfg.branch || 'main')}&t=${Date.now()}`, {
      headers: apiHeaders(cfg.token),
      cache: 'no-store'
    });
    if (fresh.ok) {
      const existing = await fresh.json();
      res = await attemptPut(existing.sha || null);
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
    commitUrl: saved.commit?.html_url || null
  };
}
