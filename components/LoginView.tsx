"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  AlertCircle,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from "lucide-react";

import InstallModal from "@/components/InstallModal";

import { createClient } from "@/lib/supabase/client";
import Logo from "@/app/icon.png";

export default function LoginView() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const isFormValid = email.trim().length > 0 && password.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || loading) return;

    setLoading(true);
    setErrorMsg("");

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg("Email atau kata sandi salah. Silakan coba lagi.");
        setLoading(false);
        return;
      }

      // Pakai hard redirect agar cookie Supabase langsung terbaca middleware
      // dan state halaman login benar-benar ter-reset
      window.location.replace("/");
    } catch {
      setErrorMsg("Terjadi kesalahan koneksi. Silakan coba lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-full flex-col justify-between bg-white text-neutral-950">
      {/* Opsional: Jika nanti punya gambar banner hitam-putih, taruh di sini */}
      {/* <div className="w-full overflow-hidden">
        <Image src="/assets/login-banner.png" alt="" width={1440} height={320} className="w-full object-cover" priority />
      </div> */}

      {/* Form Login Tengah (Minimalis & Bersih ala Threads) */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-[370px]">
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            <Image
              src={Logo}
              alt="Famora"
              width={48}
              height={48}
              priority
              className="h-12 w-12 object-contain"
            />
            <h1 className="text-[15px] font-bold tracking-tight text-neutral-950">
              Login dengan akun Famora Anda
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-2.5">
            {/* Input Email */}
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nama pengguna, telepon, atau email"
              autoComplete="email"
              required
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50/70 px-4 py-3.5 text-sm text-neutral-950 placeholder:text-neutral-400 transition focus:border-neutral-400 focus:bg-white focus:outline-none"
            />

            {/* Input Kata Sandi */}
            <div className="relative flex items-center">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kata Sandi"
                autoComplete="current-password"
                required
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50/70 py-3.5 pl-4 pr-11 text-sm text-neutral-950 placeholder:text-neutral-400 transition focus:border-neutral-400 focus:bg-white focus:outline-none"
              />
              {password.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute right-3.5 rounded-lg p-1 text-neutral-400 transition hover:text-neutral-900"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>

            {/* Pesan Error */}
            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Tombol Login */}
            <button
              type="submit"
              disabled={!isFormValid || loading}
              className={`mt-1 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold text-white transition active:scale-[0.99] ${
                isFormValid && !loading
                  ? "bg-black hover:bg-neutral-800"
                  : "cursor-not-allowed bg-black/85 opacity-80"
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <span>Login</span>
              )}
            </button>
          </form>

          {/* Lupa Kata Sandi */}
          <div className="mt-4 text-center">
            <button
              type="button"
              className="text-xs font-medium text-neutral-400 transition hover:text-neutral-800"
            >
              Lupa kata sandi?
            </button>
          </div>

          {/* Divider "atau" */}
          <div className="my-5 flex items-center justify-center gap-3">
            <div className="h-px w-8 bg-neutral-200" />
            <span className="text-xs text-neutral-400">atau</span>
            <div className="h-px w-8 bg-neutral-200" />
          </div>

          {/* Kartu Info Akses Privat Keluarga */}
          <div className="flex w-full items-center justify-between rounded-2xl border border-neutral-200 bg-white px-5 py-4 transition hover:bg-neutral-50/70">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-100 bg-neutral-50 p-1.5">
                <Image
                  src={Logo}
                  alt="Famora"
                  width={28}
                  height={28}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold text-neutral-950">
                  Khusus Keluarga Famora
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-neutral-500">
                  <Lock className="h-3 w-3 shrink-0" />
                  Akun dibuat oleh Admin Keluarga
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-neutral-300" />
          </div>
        </div>
        <InstallModal />
      </main>

      {/* Footer Minimal */}
      <footer className="px-4 pb-6 pt-2 text-center text-[11px] text-neutral-400">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span>© 2026 Famora</span>
          <span>Developed by Ahmad Fauzan</span>
          <span className="hover:text-neutral-600">Ketentuan</span>
          <span className="hover:text-neutral-600">Kebijakan Privasi</span>
        </div>
      </footer>
    </div>
  );
}
