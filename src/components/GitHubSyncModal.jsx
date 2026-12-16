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

  const inputCls = darkMode
    ? 'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-blue-500'
    : 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15';
  const labelCls = darkMode ? 'mb-1 block text-[11px] font-bold text-slate-400' : 'mb-1 block text-[11px] font-bold text-slate-700';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className={`w-full max-w-xl overflow-hidden rounded-2xl border shadow-2xl ${
          darkMode ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b px-6 py-4 ${
            darkMode ? 'border-slate-800' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                darkMode ? 'bg-blue-500/15 text-blue-400' : 'bg-blue-100 text-blue-700'
              }`}
            >
              <Cloud className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold">GitHub Cloud Auto-Sync (Lintas Perangkat)</h2>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Simpan otomatis ke repo Private &amp; sinkronkan real-time antar MacBook, Windows 10, dan HP.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl p-1.5 ${
              darkMode ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-500 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleTestAndSave} className="max-h-[78vh] space-y-4 overflow-y-auto p-6">
          {/* Status banner */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3.5 text-xs font-medium ${
              syncState.status === 'error'
                ? darkMode
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                  : 'border-rose-300 bg-rose-50 text-rose-800'
                : syncState.status === 'synced'
                ? darkMode
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : darkMode
                ? 'border-slate-700 bg-slate-950 text-slate-300'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2">
              {syncState.status === 'syncing' ? (
                <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
              ) : syncState.status === 'synced' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : syncState.status === 'error' ? (
                <AlertCircle className="h-4 w-4 text-rose-600" />
              ) : (
                <Lock className="h-4 w-4 text-slate-500" />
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
              <label className={labelCls}>Username / Owner GitHub</label>
              <input
                type="text"
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Nama Repo Private Penyimpanan</label>
              <input
                type="text"
                value={form.repo}
                onChange={(e) => setForm({ ...form, repo: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Branch</label>
              <input
                type="text"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Path File Database di Repo</label>
              <input
                type="text"
                value={form.path}
                onChange={(e) => setForm({ ...form, path: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className={labelCls}>GitHub Personal Access Token (hanya disimpan di browser ini)</label>
              <a
                href="https://github.com/settings/tokens/new?description=EnzioKids+Admin+Auto-Sync&scopes=repo"
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center gap-1 text-[11px] font-bold hover:underline ${
                  darkMode ? 'text-blue-400' : 'text-blue-700'
                }`}
              >
                Buat Token Permanen <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={form.token}
                onChange={(e) => setForm({ ...form, token: e.target.value })}
                placeholder="ghp_... atau github_pat_..."
                className={`${inputCls} py-2.5 pr-10 font-mono`}
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className={`absolute right-2.5 top-2 rounded-lg p-1 ${
                  darkMode ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className={`flex cursor-pointer items-center gap-2 text-xs select-none ${darkMode ? 'text-slate-300' : 'text-slate-700'}`}>
            <input
              type="checkbox"
              checked={form.autoSync !== false}
              onChange={(e) => setForm({ ...form, autoSync: e.target.checked })}
              className="h-4 w-4 rounded border-slate-400 text-blue-600"
            />
            Otomatis simpan ke GitHub &amp; cek update dari perangkat lain tiap 45 detik
          </label>

          {/* 1-Click Share Auto-Connect to Other Devices */}
          {form.token?.trim() && (
            <div
              className={`rounded-xl border p-3.5 ${
                darkMode ? 'border-indigo-500/35 bg-indigo-500/10' : 'border-indigo-200 bg-indigo-50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Share2 className={`h-4 w-4 ${darkMode ? 'text-indigo-400' : 'text-indigo-700'}`} />
                  <div>
                    <div className={`text-xs font-extrabold ${darkMode ? 'text-indigo-200' : 'text-indigo-900'}`}>
                      Bagikan Auto-Connect ke Perangkat Lain
                    </div>
                    <div className={`text-[11px] ${darkMode ? 'text-indigo-300/80' : 'text-indigo-800'}`}>
                      Kirim link ini ke HP / Windows 10 / MacBook tim kamu — sekali buka langsung otomatis tersambung ke database GitHub.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  {copiedShare ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedShare ? 'Link Disalin ✓' : 'Salin Link Auto-Connect'}
                </button>
              </div>
              <div className={`mt-2 text-[10.5px] font-medium ${darkMode ? 'text-amber-300/90' : 'text-amber-800'}`}>
                Catatan keamanan: Link berisi token akses repo Private. Bagikan hanya ke perangkat pribadi atau admin internal kamu.
              </div>
            </div>
          )}

          {testResult && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                testResult.ok
                  ? darkMode
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : darkMode
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                  : 'border-rose-300 bg-rose-50 text-rose-800'
              }`}
            >
              {testResult.ok
                ? `Terhubung ke ${testResult.fullName} (${testResult.isPrivate ? 'Private' : 'Public'}) — siap auto-sync!`
                : `Gagal terhubung: ${testResult.error}`}
            </div>
          )}

          <div
            className={`rounded-xl border p-3.5 text-[11px] leading-relaxed ${
              darkMode ? 'border-slate-800 bg-slate-950 text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            <div className={`mb-1 font-bold ${darkMode ? 'text-slate-200' : 'text-slate-900'}`}>
              Cara buat token permanen (cukup 1x di perangkat pertama):
            </div>
            <ol className="list-decimal space-y-1 pl-4">
              <li>Klik <strong>Buat Token Permanen</strong> di atas (izin <code>repo</code> sudah otomatis tercentang).</li>
              <li>Ubah <strong>Expiration</strong> menjadi <strong>No expiration</strong>, lalu klik <em>Generate token</em>.</li>
              <li>Salin kode <code>ghp_...</code> dan tempel di kolom atas, lalu klik <em>Simpan &amp; Tes Koneksi</em>.</li>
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
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-50 ${
                  darkMode
                    ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                }`}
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
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-50 ${
                  darkMode
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                <UploadCloud className="h-3.5 w-3.5" /> Simpan ke GitHub Sekarang
              </button>
            </div>

            <button
              type="submit"
              disabled={testing}
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {testing ? 'Mengetes...' : 'Simpan & Tes Koneksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
