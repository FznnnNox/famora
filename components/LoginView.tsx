"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import LoginHeroImg from "@/public/assets/login-hero.png";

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

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setErrorMsg("Email atau kata sandi salah. Silakan coba lagi.");
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  };

  return (
    <div className="grid min-h-dvh w-full bg-white text-black lg:grid-cols-[1.2fr_1fr]">
      {/* Kolom Kiri: Branding, Headline & Gambar Ilustrasi */}
      <section className="relative hidden flex-col justify-between border-r border-neutral-200 px-10 py-8 lg:flex">
        <Link
          href="/"
          className="w-fit text-3xl font-extrabold tracking-tight text-black"
        >
          f<span className="text-red-600">.</span>
        </Link>

        <div className="mx-auto flex max-w-[520px] flex-col items-center text-center">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-black xl:text-[42px]">
            Lihat momen sehari-hari dari{" "}
            <span className="text-red-600">teman dekatmu.</span>
          </h1>

          <div className="mt-10 w-full max-w-[380px]">
            <Image
              src={LoginHeroImg}
              alt="Ilustrasi momen teman dekat"
              className="h-auto w-full object-contain"
              priority
            />
          </div>
        </div>

        <div className="h-6" aria-hidden="true" />
      </section>

      {/* Kolom Kanan: Form Login */}
      <section className="flex flex-col items-center justify-center px-6 py-10 sm:px-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 text-center lg:hidden">
            <span className="text-4xl font-extrabold tracking-tight text-black">
              f<span className="text-red-600">.</span>
            </span>
          </div>

          <h2 className="mb-5 text-xl font-semibold text-black">
            Masuk ke{" "}
            <span className="font-extrabold tracking-tight">
              fam<span className="text-red-600">o</span>ra
            </span>
          </h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {/* Input Email dengan Floating Label */}
            <div className="relative rounded-2xl border border-neutral-300 transition-colors focus-within:border-red-600">
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder=" "
                required
                className="peer w-full bg-transparent px-4 pb-2.5 pt-6 text-sm text-black focus:outline-none"
              />
              <label
                htmlFor="email"
                className="pointer-events-none absolute left-4 top-2 text-[11px] font-medium text-neutral-500 transition-all duration-150 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[11px] peer-focus:font-medium"
              >
                Email
              </label>
            </div>

            {/* Input Password dengan Floating Label */}
            <div className="relative flex items-center rounded-2xl border border-neutral-300 transition-colors focus-within:border-red-600">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder=" "
                required
                className="peer w-full bg-transparent pb-2.5 pl-4 pr-11 pt-6 text-sm text-black focus:outline-none"
              />
              <label
                htmlFor="password"
                className="pointer-events-none absolute left-4 top-2 text-[11px] font-medium text-neutral-500 transition-all duration-150 peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm peer-placeholder-shown:font-normal peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[11px] peer-focus:font-medium"
              >
                Kata sandi
              </label>

              {password.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                  className="absolute right-4 text-neutral-500 hover:text-black"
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
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
                {errorMsg}
              </p>
            )}

            {/* Tombol Masuk */}
            <button
              type="submit"
              disabled={!isFormValid || loading}
              className={`mt-2 w-full rounded-full py-3 text-sm font-semibold text-white transition ${
                isFormValid && !loading
                  ? "bg-red-600 hover:bg-red-700"
                  : "cursor-not-allowed bg-red-600/45"
              }`}
            >
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>

          <div className="mt-4 text-center">
            <button
              type="button"
              className="text-sm font-medium text-neutral-800 hover:text-red-600 hover:underline"
            >
              Lupa kata sandi?
            </button>
          </div>

          <div className="mt-10 text-center text-xs font-medium text-neutral-500">
            Developed by Ahmad Fauzan | © 2026 Famora
          </div>
        </div>
      </section>
    </div>
  );
}
