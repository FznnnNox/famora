"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Camera, Check, Loader2, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function EditProfileView() {
  const router = useRouter();
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      setUserId(user.id);

      const { data, error } = await supabase
        .from("profiles")
        .select("username, full_name, bio, avatar_url")
        .eq("id", user.id)
        .single();

      if (!error && data) {
        setFullName(data.full_name || "");
        setUsername(data.username || "");
        setBio(data.bio || "");
        setAvatarUrl(data.avatar_url || null);
      }

      setLoading(false);
    };

    loadProfile();
  }, [supabase, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage({ type: "error", text: "File harus berupa gambar (JPG/PNG/WEBP)." });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage({ type: "error", text: "Ukuran foto maksimal 2 MB." });
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || saving) return;

    const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, "");
    if (!cleanUsername) {
      setMessage({ type: "error", text: "Username tidak boleh kosong." });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      let nextAvatarUrl = avatarUrl;

      // Upload foto baru jika dipilih
      if (selectedFile) {
        const fileExt = selectedFile.name.split(".").pop() || "jpg";
        const filePath = `${userId}/avatar-${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(filePath, selectedFile, { upsert: true });

        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from("avatars").getPublicUrl(filePath);

        nextAvatarUrl = publicUrl;
      }

      // Update tabel profiles
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          username: cleanUsername,
          bio: bio.trim(),
          avatar_url: nextAvatarUrl,
        })
        .eq("id", userId);

      if (updateError) {
        if (updateError.code === "23505") {
          setMessage({
            type: "error",
            text: "Username sudah dipakai akun lain. Coba username berbeda.",
          });
          setSaving(false);
          return;
        }
        throw updateError;
      }

      setAvatarUrl(nextAvatarUrl);
      setUsername(cleanUsername);
      setSelectedFile(null);
      setPreviewUrl(null);
      setMessage({ type: "success", text: "Profil berhasil diperbarui." });
      router.refresh();
    } catch {
      setMessage({
        type: "error",
        text: "Gagal menyimpan perubahan. Silakan coba lagi.",
      });
    } finally {
      setSaving(false);
    }
  };

  const shownAvatar = previewUrl || avatarUrl;

  if (loading) {
    return (
      <main className="flex min-h-dvh flex-1 items-center justify-center px-4">
        <Loader2 className="h-6 w-6 animate-spin text-neutral-500" />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[600px] flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pt-10">
      {/* Header */}
      <div className="mb-8 flex items-center gap-3">
        <Link
          href="/"
          className="flex h-9 w-9 items-center justify-center rounded-full text-black transition hover:bg-neutral-100"
          aria-label="Kembali ke beranda"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold tracking-tight text-black">
          Edit Profil
        </h1>
      </div>

      {/* Kartu Ganti Foto */}
      <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl bg-neutral-100 p-4">
        <div className="flex min-w-0 items-center gap-3.5">
          {shownAvatar ? (
            <img
              src={shownAvatar}
              alt="Foto profil"
              className="h-14 w-14 shrink-0 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-200 text-neutral-500">
              <User className="mt-2 h-11 w-11 fill-neutral-500 stroke-none" />
            </div>
          )}

          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-black">
              {username || "username"}
            </p>
            <p className="truncate text-xs text-neutral-500">
              {fullName || "Nama lengkap"}
            </p>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex shrink-0 items-center gap-1.5 rounded-xl bg-black px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
        >
          <Camera className="h-4 w-4" />
          <span>Ubah foto</span>
        </button>
      </div>

      {/* Form Edit Profil */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label
            htmlFor="fullName"
            className="mb-1.5 block text-sm font-semibold text-black"
          >
            Nama Lengkap
          </label>
          <input
            id="fullName"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Masukkan nama lengkap"
            className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm text-black placeholder:text-neutral-400 focus:border-red-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="username"
            className="mb-1.5 block text-sm font-semibold text-black"
          >
            Username
          </label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="username"
            required
            className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm text-black placeholder:text-neutral-400 focus:border-red-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="bio"
            className="mb-1.5 block text-sm font-semibold text-black"
          >
            Bio
          </label>
          <textarea
            id="bio"
            rows={3}
            maxLength={150}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Ceritakan sedikit tentang dirimu"
            className="w-full resize-none rounded-2xl border border-neutral-300 px-4 py-3 text-sm text-black placeholder:text-neutral-400 focus:border-red-600 focus:outline-none"
          />
          <p className="mt-1 text-right text-xs text-neutral-400">
            {bio.length}/150
          </p>
        </div>

        {message && (
          <div
            className={`flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-medium ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-600"
            }`}
          >
            {message.type === "success" && <Check className="h-4 w-4" />}
            <span>{message.text}</span>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Link
            href="/"
            className="rounded-full border border-neutral-300 px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-neutral-100"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{saving ? "Menyimpan..." : "Simpan Perubahan"}</span>
          </button>
        </div>
      </form>
    </main>
  );
}