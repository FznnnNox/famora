"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  RefreshCw,
  ShieldPlus,
  UserPlus,
  X,
} from "lucide-react";

const OTP_LENGTH = 6; // Ubah ke 8 jika Email OTP Length di Supabase tetap 8 digit
const RESEND_COOLDOWN_SEC = 60;

interface AddMemberModalProps {
  isOpen: boolean;
  mode: "user" | "admin";
  onClose: () => void;
  onSuccess?: () => void;
}

interface ToastData {
  title: string;
  description: string;
  username: string;
}

export default function AddMemberModal({
  isOpen,
  mode,
  onClose,
  onSuccess,
}: AddMemberModalProps) {
  const [step, setStep] = useState<"form" | "otp">("form");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [pendingEmail, setPendingEmail] = useState("");
  const [pendingUsername, setPendingUsername] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(
    Array(OTP_LENGTH).fill("")
  );
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [toastData, setToastData] = useState<ToastData | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const otpCode = otpDigits.join("");
  const isAdminMode = mode === "admin";

  useEffect(() => {
    if (!isOpen) return;
    setStep("form");
    setFullName("");
    setUsername("");
    setEmail("");
    setPassword("");
    setPendingEmail("");
    setPendingUsername("");
    setOtpDigits(Array(OTP_LENGTH).fill(""));
    setCooldown(0);
    setShowPassword(false);
    setErrorMsg(null);
    setInfoMsg(null);
  }, [isOpen, mode]);

  useEffect(() => {
    if (!isOpen || step !== "otp") return;
    const t = setTimeout(() => inputRefs.current[0]?.focus(), 80);
    return () => clearTimeout(t);
  }, [isOpen, step]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting && !resending) onCloseRef.current();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting, resending]);

  useEffect(() => {
    if (!toastData) return;
    const timer = setTimeout(() => setToastData(null), 5000);
    return () => clearTimeout(timer);
  }, [toastData]);

  const handleOtpChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const sliced = cleaned.slice(0, OTP_LENGTH).split("");
      setOtpDigits((prev) => {
        const next = [...prev];
        sliced.forEach((digit, i) => {
          next[i] = digit;
        });
        return next;
      });
      const focusIdx = Math.min(sliced.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      setErrorMsg(null);
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    setErrorMsg(null);

    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;

    const next = Array(OTP_LENGTH).fill("");
    pasted.split("").forEach((digit, i) => {
      next[i] = digit;
    });
    setOtpDigits(next);
    setErrorMsg(null);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim(),
          email: email.trim(),
          password,
          role: mode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Gagal menambahkan akun.");
        return;
      }

      setPendingEmail(data.user.email);
      setPendingUsername(data.user.username);
      setOtpDigits(Array(OTP_LENGTH).fill(""));
      setCooldown(RESEND_COOLDOWN_SEC);
      setInfoMsg(null);
      setStep("otp");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan jaringan."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || otpCode.length < OTP_LENGTH) return;

    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const res = await fetch("/api/admin/verify-user-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: pendingEmail,
          token: otpCode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Kode OTP tidak valid.");
        return;
      }

      setToastData({
        title: `${isAdminMode ? "Admin" : "User"} berhasil ditambahkan`,
        description: `Akun @${pendingUsername} sudah aktif dan siap digunakan.`,
        username: pendingUsername,
      });
      window.dispatchEvent(new Event("famora:member-created"));
      onSuccess?.();
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan jaringan."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resending || cooldown > 0 || !pendingEmail) return;
    setResending(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const res = await fetch("/api/admin/verify-user-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pendingEmail, action: "resend" }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Gagal mengirim ulang OTP.");
        return;
      }

      setOtpDigits(Array(OTP_LENGTH).fill(""));
      setCooldown(RESEND_COOLDOWN_SEC);
      setInfoMsg("Kode OTP baru telah dikirim ke email.");
      inputRefs.current[0]?.focus();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan jaringan."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      {/* Toast Notifikasi Modern */}
      {toastData && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 top-5 z-[120] w-full max-w-[360px] rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-[0_12px_32px_rgba(0,0,0,0.08)]"
        >
          <div className="flex items-start gap-3">
            {/* Ikon kiri */}
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>

            {/* Konten teks + aksi */}
            <div className="min-w-0 flex-1 pr-2">
              <p className="text-sm font-semibold leading-snug text-neutral-950">
                {toastData.title}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-neutral-500">
                {toastData.description}
              </p>

              <div className="mt-2.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setToastData(null)}
                  className="text-xs font-medium text-neutral-500 transition hover:text-neutral-800"
                >
                  Tutup
                </button>
                <Link
                  href={`/profile/${toastData.username}`}
                  onClick={() => setToastData(null)}
                  className="text-xs font-semibold text-emerald-600 transition hover:text-emerald-700"
                >
                  Lihat Profil
                </Link>
              </div>
            </div>

            {/* Tombol X kanan atas */}
            <button
              type="button"
              onClick={() => setToastData(null)}
              aria-label="Tutup notifikasi"
              className="shrink-0 rounded-md p-0.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Modal Tambah User / Verifikasi OTP */}
      {isOpen && (
        <div
          role="dialog"
          aria-label={
            step === "otp"
              ? "Verifikasi OTP"
              : isAdminMode
                ? "Tambah Admin"
                : "Tambah User"
          }
          onClick={() => {
            if (!submitting && !resending) onClose();
          }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[420px] overflow-hidden rounded-[10px] border border-neutral-200/80 bg-white text-black shadow-2xl"
          >
            {step === "form" ? (
              <>
                {/* Header Form */}
                <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                        isAdminMode
                          ? "bg-red-50 text-red-600"
                          : "bg-neutral-100 text-neutral-900"
                      }`}
                    >
                      {isAdminMode ? (
                        <ShieldPlus className="h-5 w-5" />
                      ) : (
                        <UserPlus className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-black">
                        {isAdminMode ? "Tambah Admin" : "Tambah User"}
                      </h2>
                      <p className="text-xs text-neutral-500">
                        {isAdminMode
                          ? "Memiliki akses penuh mengelola akun"
                          : "Akun anggota keluarga standar"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={onClose}
                    aria-label="Tutup"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-100 hover:text-black disabled:opacity-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Body Form */}
                <form onSubmit={handleSubmit} className="space-y-4 p-6">
                  {errorMsg && (
                    <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Masukkan nama lengkap"
                      className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-black placeholder:text-neutral-400 transition focus:border-black focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                      Username
                    </label>
                    <div className="relative flex items-center">
                      <span className="pointer-events-none absolute left-3.5 text-sm text-neutral-400">
                        @
                      </span>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) =>
                          setUsername(
                            e.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9._]/g, "")
                          )
                        }
                        placeholder="username"
                        className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2.5 pl-8 pr-3.5 text-sm text-black placeholder:text-neutral-400 transition focus:border-black focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@gmail.com"
                      className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-black placeholder:text-neutral-400 transition focus:border-black focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                      Password
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2.5 pl-3.5 pr-10 text-sm text-black placeholder:text-neutral-400 transition focus:border-black focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? "Sembunyikan password"
                            : "Lihat password"
                        }
                        className="absolute right-3 text-neutral-400 transition hover:text-black"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={onClose}
                      className="flex-1 rounded-xl bg-neutral-100 py-2.5 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-200 disabled:opacity-50"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white transition active:scale-[0.98] disabled:opacity-50 ${
                        isAdminMode
                          ? "bg-red-600 hover:bg-red-700"
                          : "bg-black hover:bg-neutral-800"
                      }`}
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <span>{isAdminMode ? "Buat Admin" : "Buat User"}</span>
                      )}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              /* Step Verifikasi OTP Modern & Elegan */
              <div className="p-6">
                <button
                  type="button"
                  disabled={submitting || resending}
                  onClick={onClose}
                  aria-label="Tutup"
                  className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-100 hover:text-black disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="flex flex-col items-center text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 text-emerald-600 ring-4 ring-emerald-50/70">
                    <MailCheck className="h-7 w-7" />
                  </div>

                  <h2 className="text-lg font-bold tracking-tight text-neutral-950">
                    Verifikasi Email
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                    Masukkan kode {OTP_LENGTH} digit yang telah dikirim ke
                  </p>
                  <div className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-semibold text-neutral-800">
                    <span className="truncate">{pendingEmail}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-neutral-400">
                    untuk akun{" "}
                    <span className="font-medium text-neutral-600">
                      @{pendingUsername}
                    </span>
                  </p>
                </div>

                <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5">
                  {errorMsg && (
                    <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {infoMsg && (
                    <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{infoMsg}</span>
                    </div>
                  )}

                  {/* Kotak OTP Segmented */}
                  <div className="flex items-center justify-center gap-2">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          inputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={OTP_LENGTH}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        onPaste={handleOtpPaste}
                        aria-label={`Digit OTP ke-${idx + 1}`}
                        className={`h-12 ${
                          OTP_LENGTH > 6 ? "w-9 text-base" : "w-11 text-lg"
                        } rounded-xl border bg-neutral-50 text-center font-bold text-neutral-950 transition focus:bg-white focus:outline-none focus:ring-2 ${
                          errorMsg
                            ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                            : digit
                              ? "border-neutral-900 bg-white focus:border-black focus:ring-neutral-200"
                              : "border-neutral-200 focus:border-black focus:ring-neutral-200"
                        }`}
                      />
                    ))}
                  </div>

                  {/* Kirim ulang dengan cooldown */}
                  <div className="text-center text-xs text-neutral-500">
                    {cooldown > 0 ? (
                      <span>
                        Kirim ulang kode dalam{" "}
                        <span className="font-semibold tabular-nums text-neutral-900">
                          {cooldown}d
                        </span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={resending}
                        className="inline-flex items-center gap-1.5 font-semibold text-neutral-900 underline decoration-neutral-300 underline-offset-4 transition hover:decoration-neutral-900 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${
                            resending ? "animate-spin" : ""
                          }`}
                        />
                        {resending ? "Mengirim ulang..." : "Kirim ulang kode OTP"}
                      </button>
                    )}
                  </div>

                  {/* Tombol Aksi */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={submitting || resending}
                      onClick={onClose}
                      className="flex-1 rounded-xl bg-neutral-100 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-200 disabled:opacity-50"
                    >
                      Nanti saja
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || otpCode.length < OTP_LENGTH}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-black py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-neutral-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <span>Verifikasi</span>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}