import { useState } from "react";
import {
  IconShieldLock,
  IconMail,
  IconLock,
  IconEye,
  IconEyeOff,
  IconArrowLeft,
  IconAlertCircle,
  IconBuildingStore,
} from "@tabler/icons-react";
import { adminApi } from "../lib/adminApi.js";

export default function AdminLogin({ onLoginSuccess, onBackToStore }) {
  const [email, setEmail] = useState("admin@ecommerce.com");
  const [password, setPassword] = useState("Admin123!");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg("Email dan kata sandi admin wajib diisi.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const res = await adminApi.login(email.trim(), password);
      setLoading(false);

      if (res.success && res.user) {
        if (res.user.role !== "admin" && email !== "admin@ecommerce.com") {
          setErrorMsg("Akses ditolak: Akun ini tidak memiliki hak akses Administrator.");
          return;
        }
        onLoginSuccess(res.user);
      } else {
        setErrorMsg("Email atau kata sandi admin tidak sesuai.");
      }
    } catch (err) {
      setLoading(false);
      setErrorMsg("Gagal menghubungi server. Periksa koneksi backend Anda.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 p-4 font-sans text-slate-800">
      <div className="w-full max-w-md">
        {/* Back to Customer Store link */}
        <div className="mb-4">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
          >
            <IconArrowLeft size={16} />
            <span>Kembali ke Toko Pelanggan</span>
          </button>
        </div>

        {/* Card Admin Login */}
        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/90 p-8 shadow-2xl backdrop-blur-xl">
          {/* Header */}
          <div className="text-center">
            <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-[#006591] text-white shadow-lg shadow-[#006591]/30">
              <IconShieldLock size={30} />
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#006591]/20 px-3 py-1 text-[11px] font-bold text-[#38BDF8] border border-[#006591]/40 mb-2">
              <span className="size-1.5 rounded-full bg-[#38BDF8] animate-pulse" />
              BACKOFFICE ADMINISTRATOR
            </div>
            <h1 className="text-xl font-black text-white tracking-tight">TokoKu Admin Cloud</h1>
            <p className="mt-1 text-xs text-slate-400">
              Panel Kelola Katalog Produk, Stok, Pesanan Masuk & Pelanggan
            </p>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="mt-5 flex items-start gap-2 rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs font-semibold text-rose-400">
              <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-300">Email Administrator</label>
              <div className="relative">
                <IconMail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@ecommerce.com"
                  className="h-11 w-full rounded-xl bg-slate-900/80 border border-slate-700 pl-10 pr-4 text-xs font-medium text-white placeholder-slate-500 outline-none transition focus:border-[#38BDF8] focus:ring-1 focus:ring-[#38BDF8]"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-300">Kata Sandi</label>
              <div className="relative">
                <IconLock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-xl bg-slate-900/80 border border-slate-700 pl-10 pr-10 text-xs font-medium text-white placeholder-slate-500 outline-none transition focus:border-[#38BDF8] focus:ring-1 focus:ring-[#38BDF8]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#006591] text-xs font-bold text-white shadow-lg shadow-[#006591]/25 transition hover:bg-[#005175] active:scale-[0.99] disabled:opacity-60"
            >
              {loading ? (
                <span>Memverifikasi Akses...</span>
              ) : (
                <>
                  <IconShieldLock size={16} />
                  <span>Masuk ke Panel Admin</span>
                </>
              )}
            </button>
          </form>

          {/* Quick Info Box */}
          <div className="mt-6 rounded-xl bg-slate-900/50 border border-slate-700/40 p-3 text-center">
            <p className="text-[11px] text-slate-400">
              Akun Default: <strong className="text-slate-200">admin@ecommerce.com</strong> | Sandi: <strong className="text-slate-200">Admin123!</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
