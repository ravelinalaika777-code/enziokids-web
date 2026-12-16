import React, { useState } from 'react';
import {
  Cloud,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  UploadCloud,
  DownloadCloud,
  Eye,
  EyeOff,
  ExternalLink,
  X,
  Lock,
  Share2,
  Copy,
  Check
} from 'lucide-react';
import { testGitHubConnection, buildShareAutoConnectUrl } from '../lib/githubSync';

export default function GitHubSyncModal({
  config,
  syncState,
  onSaveConfig,
  onPullNow,
  onPushNow,
  onClose,
  darkMode = true
}) {
  const [form, setForm] = useState({ ...config });
  const [showToken, setShowToken] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const handleTestAndSave = async (e) => {
    e.preventDefault();
    setTesting(true);
    setTestResult(null);
    const res = await testGitHubConnection(form);
    setTesting(false);
    setTestResult(res);
    if (res.ok) {
      onSaveConfig(form);
    }
  };

  const handleCopyShareLink = () => {
    const link = buildShareAutoConnectUrl(form);
    if (!link) return;
    try {
      navigator.clipboard?.writeText(link);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    } catch (_) {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div
        className={`w-full max-w-xl overflow-hidden rounded-3xl border shadow-2xl ${
          darkMode ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800/80 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
              <Cloud className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold">GitHub Cloud Auto-Sync (Lintas Perangkat)</h2>
              <p className="text-xs text-slate-400">
                Simpan otomatis ke repo Private &amp; sinkronkan real-time antar MacBook, Windows 10, dan HP.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleTestAndSave} className="max-h-[78vh] space-y-4 overflow-y-auto p-6">
          {/* Status banner */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3.5 text-xs ${
              syncState.status === 'error'
                ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                : syncState.status === 'synced'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-700 bg-slate-950/60 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {syncState.status === 'syncing' ? (
                <RefreshCw className="h-4 w-4 animate-spin text-blue-400" />
              ) : syncState.status === 'synced' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : syncState.status === 'error' ? (
                <AlertCircle className="h-4 w-4 text-rose-400" />
              ) : (
                <Lock className="h-4 w-4 text-slate-400" />
              )}
              <span>{syncState.message || 'Belum terhubung ke GitHub Cloud.'}</span>
            </div>
            {syncState.lastSyncedAt && (
              <span className="text-[11px] opacity-80">
                Terakhir sync: {new Date(syncState.lastSyncedAt).toLocaleTimeString('id-ID')}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-400">Username / Owner GitHub</label>
              <input
                type="text"
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-400">Nama Repo Private Penyimpanan</label>
              <input
                type="text"
                value={form.repo}
                onChange={(e) => setForm({ ...form, repo: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-400">Branch</label>
              <input
                type="text"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-400">Path File Database di Repo</label>
              <input
                type="text"
                value={form.path}
                onChange={(e) => setForm({ ...form, path: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-400">
                GitHub Personal Access Token (hanya disimpan di browser ini)
              </label>
              <a
                href="https://github.com/settings/personal-access-tokens/new"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-400 hover:underline"
              >
                Buat Token di GitHub <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={form.token}
                onChange={(e) => setForm({ ...form, token: e.target.value })}
                placeholder="github_pat_..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-3 pr-10 font-mono text-xs text-white outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="absolute right-2.5 top-2 rounded-lg p-1 text-slate-400 hover:text-white"
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300 select-none">
            <input
              type="checkbox"
              checked={form.autoSync !== false}
              onChange={(e) => setForm({ ...form, autoSync: e.target.checked })}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-blue-500"
            />
            Otomatis simpan ke GitHub &amp; cek update dari perangkat lain tiap 45 detik
          </label>

          {/* 1-Click Share Auto-Connect to Other Devices */}
          {form.token?.trim() && (
            <div className="rounded-2xl border border-indigo-500/35 bg-indigo-500/10 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Share2 className="h-4 w-4 text-indigo-400" />
                  <div>
                    <div className="text-xs font-extrabold text-indigo-200">Bagikan Auto-Connect ke Perangkat Lain</div>
                    <div className="text-[11px] text-indigo-300/80">
                      Kirim link ini ke HP / Windows 10 / MacBook tim kamu — sekali buka langsung otomatis tersambung ke database GitHub (tetap butuh ID &amp; Password login).
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                >
                  {copiedShare ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedShare ? 'Link Disalin ✓' : 'Salin Link Auto-Connect'}
                </button>
              </div>
              <div className="mt-2 text-[10.5px] text-amber-300/90">
                Catatan keamanan: Link berisi token akses repo Private. Bagikan hanya ke perangkat pribadi atau admin internal kamu.
              </div>
            </div>
          )}

          {testResult && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                testResult.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              }`}
            >
              {testResult.ok
                ? `Terhubung ke ${testResult.fullName} (${testResult.isPrivate ? 'Private' : 'Public'}) — siap auto-sync!`
                : `Gagal terhubung: ${testResult.error}`}
            </div>
          )}

          {/* Quick guide */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5 text-[11px] leading-relaxed text-slate-400">
            <div className="mb-1 font-bold text-slate-200">Cara buat token dalam 30 detik (cukup 1x di perangkat pertama):</div>
            <ol className="list-decimal space-y-1 pl-4">
              <li>Klik <strong>Buat Token di GitHub</strong> di atas.</li>
              <li>Pada <strong>Repository access</strong>, pilih <em>Only select repositories</em> → pilih <code>enziokids-admin</code>.</li>
              <li>Pada <strong>Repository permissions → Contents</strong>, ubah ke <strong>Read and write</strong>, lalu klik <em>Generate token</em> dan tempel di kolom atas.</li>
            </ol>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onSaveConfig(form);
                  onPullNow(form);
                }}
                disabled={!form.token?.trim() || syncState.status === 'syncing'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
              >
                <DownloadCloud className="h-3.5 w-3.5" /> Ambil dari GitHub
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveConfig(form);
                  onPushNow(form);
                }}
                disabled={!form.token?.trim() || syncState.status === 'syncing'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
              >
                <UploadCloud className="h-3.5 w-3.5" /> Simpan ke GitHub Sekarang
              </button>
            </div>

            <button
              type="submit"
              disabled={testing}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {testing ? 'Mengetes...' : 'Simpan & Tes Koneksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
