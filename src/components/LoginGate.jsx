import React, { useState, useEffect } from 'react';
import { Lock, User, Eye, EyeOff, ShieldCheck, ArrowRight, AlertCircle, Cloud } from 'lucide-react';
import { verifyLogin, saveSession, getStoredAuthConfig } from '../lib/auth';

export default function LoginGate({ onSuccess, dbAuthOverride, cloudConnected = false }) {
  const initialUser = dbAuthOverride?.username || getStoredAuthConfig().username || 'adminmila';
  const [username, setUsername] = useState(initialUser);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (dbAuthOverride?.username) {
      setUsername(dbAuthOverride.username);
    }
  }, [dbAuthOverride?.username]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Masukkan ID dan Password terlebih dahulu.');
      return;
    }
    setChecking(true);
    try {
      const ok = await verifyLogin(username, password, dbAuthOverride);
      if (!ok) {
        await new Promise((r) => setTimeout(r, 450));
        setError('ID atau Password salah. Silakan cek kembali.');
        setChecking(false);
        return;
      }
      saveSession(username.trim(), remember);
      onSuccess(username.trim());
    } catch (_) {
      setError('Terjadi kendala saat verifikasi login.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#070B14] px-4 py-10 text-slate-100">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-emerald-500/15 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-slate-800/90 bg-slate-900/85 p-7 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3.5 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-950 shadow-lg">
            <img src="./icon.png" alt="EnzioKids Admin" className="h-full w-full object-cover" />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-[11px] font-bold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Portal Admin Privat
          </div>
          {cloudConnected && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-blue-500/35 bg-blue-500/15 px-3 py-0.5 text-[11px] font-bold text-blue-300">
              <Cloud className="h-3.5 w-3.5" /> Auto-Connect GitHub Cloud Aktif ✓
            </div>
          )}
          <h1 className="mt-2.5 text-xl font-extrabold tracking-tight text-white">EnzioKids Admin</h1>
          <p className="mt-1 text-xs text-slate-400">
            Masuk dengan ID &amp; Password untuk membuka dashboard profit, kategori produk, dan sinkronisasi GitHub.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">ID Admin</label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan ID (contoh: admin)"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/90 py-2.5 pl-10 pr-3.5 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan Password"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/90 py-2.5 pl-10 pr-11 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                title={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300 select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-blue-500 focus:ring-blue-500/30"
            />
            Ingat login di browser ini
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={checking}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60"
          >
            {checking ? 'Memeriksa...' : 'Masuk ke Dashboard'}
            {!checking && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-800 pt-4 text-center text-[11px] text-slate-500">
          ID &amp; Password dapat diganti kapan saja di menu <strong className="text-slate-300">Pengaturan</strong> setelah masuk.
        </div>
      </div>
    </div>
  );
}
