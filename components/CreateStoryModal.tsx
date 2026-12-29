"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  FolderPlus,
  ImagePlus,
  Loader2,
  Maximize2,
  Minimize2,
  Trash2,
  Type,
  Upload,
  User,
  X,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

interface CreateStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultHighlight?: string;
}

const PRESET_HIGHLIGHTS = ["Aesthetic", "Study", "Daily", "Family"];

export default function CreateStoryModal({
  isOpen,
  onClose,
  defaultHighlight = "",
}: CreateStoryModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [highlightTitle, setHighlightTitle] = useState(defaultHighlight);
  const [showCaptionInput, setShowCaptionInput] = useState(false);
  const [showHighlightInput, setShowHighlightInput] = useState(false);
  const [fitMode, setFitMode] = useState<"cover" | "contain">("cover");
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [userAvatar, setUserAvatar] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setHighlightTitle(defaultHighlight);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const loadAvatar = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select("avatar_url")
        .eq("id", user.id)
        .single();
      setUserAvatar(data?.avatar_url || null);
    };
    loadAvatar();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) handleClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, submitting, defaultHighlight]);

  if (!isOpen) return null;

  const resetForm = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setCaption("");
    setHighlightTitle("");
    setShowCaptionInput(false);
    setShowHighlightInput(false);
    setFitMode("cover");
    setIsDragging(false);
    setErrorMsg(null);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const applySelectedFile = (selected: File) => {
    if (!selected.type.startsWith("image/")) {
      setErrorMsg("Format file harus berupa gambar.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setErrorMsg(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    applySelectedFile(selected);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) applySelectedFile(dropped);
  };

  const handleSubmit = async () => {
    if (submitting || !file) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setErrorMsg("Sesi login tidak ditemukan. Silakan login ulang.");
        setSubmitting(false);
        return;
      }

      const ext = file.name.split(".").pop() || "jpg";
      const filePath = `${user.id}/stories/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("posts")
        .upload(filePath, file, { upsert: false });

      if (uploadError) {
        setErrorMsg(`Gagal upload story: ${uploadError.message}`);
        setSubmitting(false);
        return;
      }

      const { data: publicData } = supabase.storage
        .from("posts")
        .getPublicUrl(filePath);

      const { error: insertError } = await supabase.from("stories").insert({
        user_id: user.id,
        media_url: publicData.publicUrl,
        caption: caption.trim() || null,
        highlight_title: highlightTitle.trim() || null,
      });

      if (insertError) {
        setErrorMsg(`Gagal menyimpan story: ${insertError.message}`);
        setSubmitting(false);
        return;
      }

      window.dispatchEvent(new Event("famora:story-created"));
      resetForm();
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan saat upload."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Buat story baru"
      onClick={handleClose}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-6"
    >
      {/* Tombol tutup luar di desktop */}
      <button
        type="button"
        disabled={submitting}
        onClick={(e) => {
          e.stopPropagation();
          handleClose();
        }}
        aria-label="Tutup"
        className="absolute right-5 top-5 hidden h-10 w-10 items-center justify-center rounded-full bg-neutral-900/90 text-white transition hover:bg-neutral-800 disabled:opacity-50 sm:flex"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Container Kanvas 9:16 */}
      <div
        onClick={(e) => e.stopPropagation()}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={`relative flex h-[min(88vh,740px)] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl border bg-black text-white shadow-2xl transition ${
          isDragging ? "border-red-500 ring-2 ring-red-500/40" : "border-neutral-800"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onClick={(e) => e.stopPropagation()}
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="relative flex-1 overflow-hidden bg-neutral-950">
          {!previewUrl ? (
            <>
              {/* Header minimal saat belum ada foto */}
              <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 py-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleClose}
                  aria-label="Tutup"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/80"
                >
                  <X className="h-5 w-5" />
                </button>
                <span className="text-sm font-semibold tracking-tight text-white">
                  Buat story
                </span>
                <div className="h-9 w-9" />
              </div>

              {/* Dropzone tengah */}
              <div className="flex h-full w-full flex-col items-center justify-center px-8 text-center">
                <div
                  className={`mb-5 flex h-20 w-20 items-center justify-center rounded-full border transition ${
                    isDragging
                      ? "scale-105 border-red-500 bg-red-600/20 text-red-400"
                      : "border-neutral-700 bg-neutral-900 text-neutral-200"
                  }`}
                >
                  <Upload className="h-8 w-8" strokeWidth={1.6} />
                </div>
                <p className="text-base font-semibold text-white">
                  {isDragging ? "Lepaskan foto di sini" : "Seret foto ke sini"}
                </p>
                <p className="mt-1.5 text-xs text-neutral-400">
                  Foto akan tampil di story selama 24 jam, dan tersimpan di
                  profil jika dimasukkan ke sorotan.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-6 rounded-xl bg-red-600 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700 active:scale-95"
                >
                  Pilih dari komputer
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Latar blur halus ketika mode contain aktif */}
              {fitMode === "contain" && (
                <img
                  src={previewUrl}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
                />
              )}

              {/* Gambar Utama */}
              <img
                src={previewUrl}
                alt="Pratinjau story"
                className={`relative z-0 h-full w-full ${
                  fitMode === "cover" ? "object-cover" : "object-contain"
                }`}
              />

              {/* Gradasi halus atas & bawah */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/70 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/85 to-transparent" />

              {/* Toolbar Melayang Atas */}
              <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleClose}
                  aria-label="Batal"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/80"
                >
                  <X className="h-5 w-5" />
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowHighlightInput((prev) => !prev);
                      setShowCaptionInput(false);
                    }}
                    aria-label="Masukkan ke sorotan"
                    title="Masukkan ke sorotan"
                    className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm transition ${
                      showHighlightInput || highlightTitle.trim()
                        ? "bg-white text-black"
                        : "bg-black/55 text-white hover:bg-black/80"
                    }`}
                  >
                    <FolderPlus className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowCaptionInput((prev) => !prev);
                      setShowHighlightInput(false);
                    }}
                    aria-label="Tambah teks"
                    className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm transition ${
                      showCaptionInput || caption.trim()
                        ? "bg-white text-black"
                        : "bg-black/55 text-white hover:bg-black/80"
                    }`}
                  >
                    <Type className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFitMode((prev) =>
                        prev === "cover" ? "contain" : "cover"
                      )
                    }
                    aria-label={
                      fitMode === "cover" ? "Tampilkan utuh" : "Penuhi layar"
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/80"
                  >
                    {fitMode === "cover" ? (
                      <Minimize2 className="h-4 w-4" />
                    ) : (
                      <Maximize2 className="h-4 w-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Ganti foto"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/80"
                  >
                    <ImagePlus className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      if (previewUrl) URL.revokeObjectURL(previewUrl);
                      setFile(null);
                      setPreviewUrl(null);
                      setCaption("");
                      setHighlightTitle("");
                      setShowCaptionInput(false);
                      setShowHighlightInput(false);
                    }}
                    aria-label="Hapus foto"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600/85 text-white backdrop-blur-sm transition hover:bg-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Badge Sorotan Aktif */}
              {highlightTitle.trim() && !showHighlightInput && (
                <button
                  type="button"
                  onClick={() => setShowHighlightInput(true)}
                  className="absolute left-4 top-16 z-10 flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm"
                >
                  <FolderPlus className="h-3.5 w-3.5 text-red-400" />
                  <span>Sorotan: {highlightTitle.trim()}</span>
                </button>
              )}

              {/* Panel Pilih / Buat Sorotan */}
              {showHighlightInput && (
                <div className="absolute inset-x-4 bottom-5 z-20 rounded-2xl border border-white/20 bg-black/85 p-3.5 backdrop-blur-md">
                  <p className="mb-2 text-xs font-semibold text-neutral-300">
                    Kelompokkan ke Sorotan (opsional)
                  </p>
                  <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {PRESET_HIGHLIGHTS.map((name) => {
                      const active =
                        highlightTitle.trim().toLowerCase() ===
                        name.toLowerCase();
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setHighlightTitle(active ? "" : name)}
                          className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                            active
                              ? "bg-red-600 text-white"
                              : "bg-neutral-800 text-neutral-200 hover:bg-neutral-700"
                          }`}
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={highlightTitle}
                      onChange={(e) => setHighlightTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") setShowHighlightInput(false);
                      }}
                      maxLength={24}
                      placeholder="Atau ketik nama sorotan..."
                      className="flex-1 rounded-full border border-white/25 bg-neutral-900 px-3.5 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-red-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowHighlightInput(false)}
                      className="rounded-full bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-neutral-200"
                    >
                      Pilih
                    </button>
                  </div>
                </div>
              )}

              {/* Preview Teks Caption */}
              {!showCaptionInput && !showHighlightInput && caption.trim() && (
                <button
                  type="button"
                  onClick={() => setShowCaptionInput(true)}
                  className="absolute inset-x-6 bottom-6 z-10 mx-auto max-w-full rounded-xl bg-black/65 px-4 py-2 text-center text-sm font-medium text-white backdrop-blur-sm"
                >
                  {caption}
                </button>
              )}

              {/* Input Caption */}
              {showCaptionInput && (
                <div className="absolute inset-x-4 bottom-5 z-20 flex items-center gap-2">
                  <input
                    type="text"
                    autoFocus
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setShowCaptionInput(false);
                    }}
                    maxLength={150}
                    placeholder="Tulis keterangan..."
                    className="flex-1 rounded-full border border-white/30 bg-black/75 px-4 py-2.5 text-sm text-white placeholder:text-neutral-400 backdrop-blur-sm focus:border-red-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCaptionInput(false)}
                    className="rounded-full bg-white px-4 py-2.5 text-xs font-bold text-black transition hover:bg-neutral-200"
                  >
                    Selesai
                  </button>
                </div>
              )}
            </>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="absolute inset-x-4 top-16 z-30 rounded-xl border border-red-800 bg-red-950/90 px-3.5 py-2 text-center text-xs text-red-200 backdrop-blur-sm">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Bottom Action Bar */}
        {previewUrl && (
          <div className="flex items-center justify-between border-t border-neutral-800 bg-black px-4 py-3.5">
            <div className="flex items-center gap-2.5 rounded-full bg-neutral-900 py-1.5 pl-1.5 pr-4">
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt="Profil"
                  className="h-7 w-7 rounded-full border border-neutral-700 object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-800 text-white">
                  <User className="h-4 w-4" />
                </div>
              )}
              <span className="max-w-[140px] truncate text-xs font-semibold text-white">
                {highlightTitle.trim() ? highlightTitle.trim() : "Story Anda"}
              </span>
            </div>

            <button
              type="button"
              disabled={submitting || !file}
              onClick={handleSubmit}
              className="flex items-center gap-1.5 rounded-full bg-red-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-red-700 active:scale-95 disabled:opacity-40"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Bagikan</span>
                  <ChevronRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}