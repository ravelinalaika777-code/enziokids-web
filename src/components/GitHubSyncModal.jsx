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
  Check,
  Flame,
  Trash2
} from 'lucide-react';
import { testGitHubConnection, buildShareAutoConnectUrl } from '../lib/githubSync';
import { testFirebaseConnection, buildFirebaseShareUrl } from '../lib/firebaseSync';

export default function GitHubSyncModal({
  config,
  syncState,
  onSaveConfig,
  onPullNow,
  onPushNow,
  fbConfig,
  fbSyncState,
  onSaveFbConfig,
  onClearFbConfig,
  onPullFbNow,
  onPushFbNow,
  onClose,
  darkMode = false
}) {
  const defaultTab = fbConfig?.databaseUrl ? 'firebase' : config?.token ? 'github' : 'firebase';
  const [activeTab, setActiveTab] = useState(defaultTab);

  // Firebase state
  const [fbForm, setFbForm] = useState({
    databaseUrl: fbConfig?.databaseUrl || '',
    authToken: fbConfig?.authToken || '',
    nodePath: fbConfig?.nodePath || 'enziokids_admin',
    autoSync: fbConfig?.autoSync !== false
  });
  const [fbTesting, setFbTesting] = useState(false);
  const [fbTestResult, setFbTestResult] = useState(null);
  const [fbCopiedShare, setFbCopiedShare] = useState(false);
  const [showFbToken, setShowFbToken] = useState(false);
  const [copiedRules, setCopiedRules] = useState(false);

  // GitHub state
  const [form, setForm] = useState({ ...config });
  const [showToken, setShowToken] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const handleFbTestAndSave = async (e) => {
    e.preventDefault();
    setFbTesting(true);
    setFbTestResult(null);
    const res = await testFirebaseConnection(fbForm);
    setFbTesting(false);
    setFbTestResult(res);
    if (res.ok && onSaveFbConfig) {
      const saved = onSaveFbConfig(fbForm);
      if (res.hasExistingData) {
        onPullFbNow?.(saved);
      } else {
        onPushFbNow?.(saved);
      }
    }
  };

  const handleCopyFbShareLink = () => {
    const link = buildFirebaseShareUrl(fbForm);
    if (!link) return;
    try {
      navigator.clipboard?.writeText(link);
      setFbCopiedShare(true);
      setTimeout(() => setFbCopiedShare(false), 2500);
    } catch (_) {}
  };

  const handleCopyRules = () => {
    const rules = JSON.stringify({ rules: { '.read': true, '.write': true } }, null, 2);
    try {
      navigator.clipboard?.writeText(rules);
      setCopiedRules(true);
      setTimeout(() => setCopiedRules(false), 2200);
    } catch (_) {}
  };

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
  const labelCls = darkMode
    ? 'mb-1 block text-[11px] font-bold text-slate-400'
    : 'mb-1 block text-[11px] font-bold text-slate-700';

  const fbConnected = Boolean(fbConfig?.databaseUrl);
  const ghConnected = Boolean(config?.token);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className={`w-full max-w-xl overflow-hidden rounded-2xl border shadow-2xl ${
          darkMode ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b px-6 py-4 ${
            darkMode ? 'border-slate-800' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                activeTab === 'firebase'
                  ? darkMode
                    ? 'bg-amber-500/15 text-amber-400'
                    : 'bg-amber-100 text-amber-700'
                  : darkMode
                  ? 'bg-blue-500/15 text-blue-400'
                  : 'bg-blue-100 text-blue-700'
              }`}
            >
              {activeTab === 'firebase' ? <Flame className="h-5 w-5" /> : <Cloud className="h-5 w-5" />}
            </span>
            <div>
              <h2 className="text-base font-extrabold">Cloud Auto-Sync (Lintas Perangkat)</h2>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Simpan data otomatis &amp; sinkronkan real-time antar MacBook, Windows 10, dan HP.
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

        {/* Provider Tabs */}
        <div
          className={`grid grid-cols-2 gap-2 border-b px-6 py-3 ${
            darkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('firebase')}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
              activeTab === 'firebase'
                ? darkMode
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-amber-400 bg-amber-50 text-amber-900 shadow-xs'
                : darkMode
                ? 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Flame className="h-4 w-4 text-amber-500" />
            Firebase Google (Live ⭐)
            {fbConnected && <span className="h-2 w-2 rounded-full bg-emerald-500" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('github')}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
              activeTab === 'github'
                ? darkMode
                  ? 'border-blue-500/50 bg-blue-500/15 text-blue-300'
                  : 'border-blue-400 bg-blue-50 text-blue-900 shadow-xs'
                : darkMode
                ? 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Cloud className="h-4 w-4 text-blue-500" />
            GitHub Private
            {ghConnected && <span className="h-2 w-2 rounded-full bg-emerald-500" />}
          </button>
        </div>

        {/* =======================================================
            TAB 1: FIREBASE REALTIME DATABASE (GOOGLE)
           ======================================================= */}
        {activeTab === 'firebase' && (
          <form onSubmit={handleFbTestAndSave} className="max-h-[72vh] space-y-4 overflow-y-auto p-6">
            {/* Status banner */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3.5 text-xs font-medium ${
                fbSyncState?.status === 'error'
                  ? darkMode
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    : 'border-rose-300 bg-rose-50 text-rose-800'
                  : fbSyncState?.status === 'synced'
                  ? darkMode
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : darkMode
                  ? 'border-slate-700 bg-slate-950 text-slate-300'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                {fbSyncState?.status === 'syncing' ? (
                  <RefreshCw className="h-4 w-4 animate-spin text-amber-600" />
                ) : fbSyncState?.status === 'synced' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : fbSyncState?.status === 'error' ? (
                  <AlertCircle className="h-4 w-4 text-rose-600" />
                ) : (
                  <Flame className="h-4 w-4 text-amber-500" />
                )}
                <span>{fbSyncState?.message || 'Belum terhubung ke Firebase Google.'}</span>
              </div>
              {fbSyncState?.lastSyncedAt && (
                <span className="text-[11px] opacity-80">
                  Sync: {new Date(fbSyncState.lastSyncedAt).toLocaleTimeString('id-ID')}
                </span>
              )}
            </div>

            {/* Database URL */}
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className={labelCls}>URL Firebase Realtime Database</label>
                <a
                  href="https://console.firebase.google.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline dark:text-sky-400"
                >
                  Buka Firebase Console <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <input
                type="url"
                required
                value={fbForm.databaseUrl}
                onChange={(e) => setFbForm({ ...fbForm, databaseUrl: e.target.value })}
                placeholder="https://enziokids-admin-default-rtdb.asia-southeast1.firebasedatabase.app"
                className={`${inputCls} font-mono`}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Folder / Node Data</label>
                <input
                  type="text"
                  value={fbForm.nodePath}
                  onChange={(e) => setFbForm({ ...fbForm, nodePath: e.target.value })}
                  placeholder="enziokids_admin"
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Database Secret / Auth (Opsional)</label>
                <div className="relative">
                  <input
                    type={showFbToken ? 'text' : 'password'}
                    value={fbForm.authToken}
                    onChange={(e) => setFbForm({ ...fbForm, authToken: e.target.value })}
                    placeholder="Kosongkan jika pakai Test Mode"
                    className={`${inputCls} pr-9 font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowFbToken((v) => !v)}
                    className={`absolute right-2.5 top-2 ${
                      darkMode ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {showFbToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={fbForm.autoSync !== false}
                onChange={(e) => setFbForm({ ...fbForm, autoSync: e.target.checked })}
                className="h-4 w-4 rounded border-slate-400 accent-amber-600"
              />
              Auto-Save otomatis &amp; Live Real-Time Sync (&lt; 1 detik) antar perangkat
            </label>

            {/* Quick 4-step guide */}
            <div
              className={`rounded-xl border p-3.5 text-[11.5px] leading-relaxed ${
                darkMode
                  ? 'border-slate-800 bg-slate-950/80 text-slate-300'
                  : 'border-amber-200 bg-amber-50/70 text-slate-800'
              }`}
            >
              <div className="mb-1.5 font-extrabold">Cara buat Firebase Gratis (cuma 2 menit, sekali saja):</div>
              <ol className="list-decimal space-y-1 pl-4">
                <li>
                  Klik <strong>Buka Firebase Console</strong> di atas → <strong>Create a project</strong> (isi nama mis.{' '}
                  <code>enziokids-admin</code>).
                </li>
                <li>
                  Di menu kiri pilih <strong>Build → Realtime Database → Create Database</strong> → pilih server{' '}
                  <strong>Singapore</strong> → pilih <strong>Start in test mode</strong> → <strong>Enable</strong>.
                </li>
                <li>
                  Salin <strong>URL Database</strong> di bagian atas halaman Firebase (akhiran{' '}
                  <code>.firebasedatabase.app</code>) lalu tempel di kolom atas.
                </li>
                <li>
                  Klik <strong>Simpan &amp; Tes Koneksi</strong>. Jika cloud masih kosong, data Anda sekarang otomatis di-upload ke Firebase!
                </li>
              </ol>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-amber-300/50 pt-2 dark:border-slate-800">
                <span className="text-[11px] opacity-85">
                  Tips: agar tidak expired setelah 30 hari, di tab <strong>Rules</strong> Firebase pasang rules permanen:
                </span>
                <button
                  type="button"
                  onClick={handleCopyRules}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-300"
                >
                  {copiedRules ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  {copiedRules ? 'Rules Tersalin ✓' : 'Salin JSON Rules'}
                </button>
              </div>
            </div>

            {fbTestResult && (
              <div
                className={`rounded-xl border p-3 text-xs font-semibold ${
                  fbTestResult.ok
                    ? darkMode
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : darkMode
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    : 'border-rose-300 bg-rose-50 text-rose-800'
                }`}
              >
                {fbTestResult.ok
                  ? fbTestResult.hasExistingData
                    ? 'Terhubung ke Firebase ✓ Data cloud ditemukan dan sedang ditarik otomatis...'
                    : 'Terhubung ke Firebase ✓ Cloud masih kosong — data saat ini sedang di-upload otomatis...'
                  : `Gagal: ${fbTestResult.error}`}
              </div>
            )}

            {/* 1-Click Share Auto-Connect */}
            {fbForm.databaseUrl.trim() && (
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  darkMode
                    ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-200'
                    : 'border-blue-200 bg-blue-50 text-blue-950'
                }`}
              >
                <div className="mb-1 flex items-center gap-1.5 font-extrabold">
                  <Share2 className="h-3.5 w-3.5 text-blue-600 dark:text-indigo-400" />
                  Hubungkan ke Laptop / HP Lain (1 Klik)
                </div>
                <p className="mb-2.5 text-[11px] leading-relaxed opacity-85">
                  Buka link ini di MacBook, Windows 10, atau HP lain — Firebase Live Sync langsung aktif otomatis tanpa perlu ketik URL lagi.
                </p>
                <button
                  type="button"
                  onClick={handleCopyFbShareLink}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                >
                  {fbCopiedShare ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {fbCopiedShare ? 'Link Auto-Connect Tersalin ✓' : 'Salin Link Auto-Connect Firebase'}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!fbForm.databaseUrl.trim() || fbSyncState?.status === 'syncing'}
                  onClick={() => onPullFbNow?.(fbForm)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                    darkMode
                      ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <DownloadCloud className="h-3.5 w-3.5" /> Ambil dari Firebase
                </button>
                <button
                  type="button"
                  disabled={!fbForm.databaseUrl.trim() || fbSyncState?.status === 'syncing'}
                  onClick={() => onPushFbNow?.(fbForm)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                    darkMode
                      ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  <UploadCloud className="h-3.5 w-3.5" /> Simpan ke Firebase
                </button>
                {fbConnected && onClearFbConfig && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearFbConfig();
                      setFbForm({ databaseUrl: '', authToken: '', nodePath: 'enziokids_admin', autoSync: true });
                      setFbTestResult(null);
                    }}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                      darkMode
                        ? 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                        : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                    }`}
                    title="Putuskan koneksi Firebase di browser ini"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Putus
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={fbTesting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-60"
              >
                {fbTesting ? 'Mengetes...' : 'Simpan & Tes Koneksi'}
              </button>
            </div>
          </form>
        )}

        {/* =======================================================
            TAB 2: GITHUB PRIVATE REPOSITORY (BACKUP / OPSIONAL)
           ======================================================= */}
        {activeTab === 'github' && (
          <form onSubmit={handleTestAndSave} className="max-h-[72vh] space-y-4 overflow-y-auto p-6">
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
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline dark:text-sky-400"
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
                  className={`${inputCls} pr-9 font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setShowToken((v) => !v)}
                  className={`absolute right-2.5 top-2 ${
                    darkMode ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={form.autoSync !== false}
                onChange={(e) => setForm({ ...form, autoSync: e.target.checked })}
                className="h-4 w-4 rounded border-slate-400 accent-blue-600"
              />
              Otomatis simpan ke GitHub &amp; cek update dari perangkat lain tiap 45 detik
            </label>

            {testResult && (
              <div
                className={`rounded-xl border p-3 text-xs font-semibold ${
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
                  ? `Terhubung ke ${testResult.fullName} (${testResult.isPrivate ? 'Private' : 'Public'}) — siap auto-sync ✓`
                  : `Gagal: ${testResult.error}`}
              </div>
            )}

            {form.token.trim() && (
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  darkMode
                    ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-200'
                    : 'border-blue-200 bg-blue-50 text-blue-950'
                }`}
              >
                <div className="mb-1 flex items-center gap-1.5 font-extrabold">
                  <Share2 className="h-3.5 w-3.5 text-blue-600 dark:text-indigo-400" />
                  Bagikan ke Perangkat Lain (Auto-Connect 1 Klik)
                </div>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                >
                  {copiedShare ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedShare ? 'Link Auto-Connect Tersalin ✓' : 'Salin Link Auto-Connect GitHub'}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!form.token.trim() || syncState.status === 'syncing'}
                  onClick={() => onPullNow(form)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                    darkMode
                      ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <DownloadCloud className="h-3.5 w-3.5" /> Ambil dari GitHub
                </button>
                <button
                  type="button"
                  disabled={!form.token.trim() || syncState.status === 'syncing'}
                  onClick={() => onPushNow(form)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-40 ${
                    darkMode
                      ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  <UploadCloud className="h-3.5 w-3.5" /> Simpan ke GitHub
                </button>
              </div>
              <button
                type="submit"
                disabled={testing}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
              >
                {testing ? 'Mengetes...' : 'Simpan & Tes Koneksi'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
