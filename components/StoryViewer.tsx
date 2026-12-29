"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  MoreHorizontal,
  Pause,
  Play,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

export interface StoryItem {
  id: number | string;
  dbId?: string; // ID asli (UUID) dari tabel public.stories
  userId?: string; // user_id pemilik story
  username: string;
  title?: string;
  avatar: string | { src: string };
  media: string | { src: string };
  time: string;
}

export interface HighlightPreview {
  title: string;
  coverUrl: string;
  time?: string;
  onSelect: () => void;
}

interface StoryViewerProps {
  stories: StoryItem[];
  initialIndex: number;
  myId?: string | null;
  onClose: () => void;
  onDeleteStory?: (story: StoryItem) => Promise<boolean> | boolean;
  prevHighlight?: HighlightPreview | null;
  nextHighlight?: HighlightPreview | null;
}

const STORY_DURATION = 5000;

export default function StoryViewer({
  stories,
  initialIndex,
  myId = null,
  onClose,
  onDeleteStory,
  prevHighlight = null,
  nextHighlight = null,
}: StoryViewerProps) {
  const [localStories, setLocalStories] = useState<StoryItem[]>(stories);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Sinkronkan setiap kali daftar story / grup sorotan berubah
  useEffect(() => {
    setLocalStories(stories);
    setCurrentIndex(initialIndex);
    setProgress(0);
    setMenuOpen(false);
  }, [initialIndex, stories]);

  const activeStory = localStories[currentIndex];
  const isOwner = Boolean(
    myId && activeStory?.userId && myId === activeStory.userId
  );

  const handleNext = () => {
    setMenuOpen(false);
    if (currentIndex < localStories.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setProgress(0);
    } else if (nextHighlight) {
      nextHighlight.onSelect();
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    setMenuOpen(false);
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setProgress(0);
    } else if (prevHighlight) {
      prevHighlight.onSelect();
    }
  };

  const handleDelete = async () => {
    if (!activeStory || deleting) return;
    setDeleting(true);

    try {
      let ok = false;

      if (onDeleteStory) {
        ok = await onDeleteStory(activeStory);
      } else if (activeStory.dbId && myId) {
        const supabase = createClient();
        const { error } = await supabase
          .from("stories")
          .delete()
          .eq("id", activeStory.dbId)
          .eq("user_id", myId);

        if (error) {
          console.error("Gagal menghapus story:", error.message);
        } else {
          ok = true;
          window.dispatchEvent(new Event("famora:story-created"));
        }
      }

      if (ok) {
        const updated = localStories.filter((_, idx) => idx !== currentIndex);
        setMenuOpen(false);

        if (updated.length === 0) {
          onClose();
        } else {
          setLocalStories(updated);
          setCurrentIndex((prev) =>
            prev >= updated.length ? updated.length - 1 : prev
          );
          setProgress(0);
        }
      }
    } finally {
      setDeleting(false);
    }
  };

  // 1. Timer hanya menambah nilai progress (tidak memanggil onClose di dalam updater)
  useEffect(() => {
    if (!activeStory || isPaused || menuOpen || deleting) return;

    const interval = setInterval(() => {
      setProgress((prev) => Math.min(prev + 100 / (STORY_DURATION / 50), 100));
    }, 50);

    return () => clearInterval(interval);
  }, [activeStory, currentIndex, isPaused, menuOpen, deleting]);

  // 2. Pindah story / tutup viewer dilakukan di luar updater setState
  useEffect(() => {
    if (progress < 100 || !activeStory || isPaused || menuOpen || deleting) {
      return;
    }

    handleNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, activeStory, isPaused, menuOpen, deleting]);

  // Tutup dengan Escape, navigasi dengan panah keyboard
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (menuOpen) setMenuOpen(false);
        else onClose();
      }
      if (e.key === "ArrowRight" && !menuOpen) handleNext();
      if (e.key === "ArrowLeft" && !menuOpen) handlePrev();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, localStories, menuOpen, prevHighlight, nextHighlight]);

  if (!activeStory) return null;

  const avatarSrc =
    typeof activeStory.avatar === "string"
      ? activeStory.avatar
      : activeStory.avatar.src;
  const mediaSrc =
    typeof activeStory.media === "string"
      ? activeStory.media
      : activeStory.media.src;

  const headerTitle = activeStory.title || activeStory.username;

  return (
    <div
      role="dialog"
      aria-label={headerTitle}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-neutral-950/95 p-4 backdrop-blur-sm"
    >
      {/* Tombol Tutup */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup story"
        className="absolute right-5 top-5 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-neutral-800/80 text-white transition hover:bg-neutral-700"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="flex w-full max-w-[1100px] items-center justify-center gap-8">
        {/* Kartu Pratinjau Sorotan Sebelumnya (Desktop) */}
        <div className="hidden w-[180px] shrink-0 lg:flex lg:justify-end">
          {prevHighlight && (
            <button
              type="button"
              onClick={prevHighlight.onSelect}
              className="group relative aspect-[9/16] w-[150px] overflow-hidden rounded-2xl bg-neutral-900 opacity-55 transition hover:scale-105 hover:opacity-85"
            >
              <img
                src={prevHighlight.coverUrl}
                alt={prevHighlight.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 p-3 text-center">
                <span className="line-clamp-2 text-sm font-bold text-white">
                  {prevHighlight.title}
                </span>
                {prevHighlight.time && (
                  <span className="mt-1 text-xs text-neutral-300">
                    {prevHighlight.time}
                  </span>
                )}
              </div>
            </button>
          )}
        </div>

        {/* Tombol Panah Kiri */}
        <button
          type="button"
          onClick={handlePrev}
          disabled={currentIndex === 0 && !prevHighlight}
          aria-label="Story sebelumnya"
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105 disabled:pointer-events-none disabled:opacity-0 sm:flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* Viewer Utama 9:16 */}
        <div
          onClick={() => {
            if (menuOpen) setMenuOpen(false);
          }}
          className="relative h-[min(88vh,740px)] w-full max-w-[420px] shrink-0 overflow-hidden rounded-2xl bg-black shadow-2xl"
        >
          {/* Progress Bar */}
          <div className="absolute inset-x-0 top-0 z-20 flex gap-1 p-3">
            {localStories.map((s, idx) => (
              <div
                key={s.id}
                className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/35"
              >
                <div
                  className="h-full bg-white transition-all duration-75"
                  style={{
                    width:
                      idx < currentIndex
                        ? "100%"
                        : idx === currentIndex
                        ? `${progress}%`
                        : "0%",
                  }}
                />
              </div>
            ))}
          </div>

          {/* Header: Judul Sorotan / Username + Waktu + Kontrol */}
          <div className="absolute inset-x-0 top-5 z-30 flex items-center justify-between px-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src={avatarSrc}
                alt={headerTitle}
                className="h-8 w-8 shrink-0 rounded-full border border-white/40 object-cover"
              />
              <div className="flex min-w-0 items-baseline gap-2">
                <span className="truncate text-sm font-bold text-white drop-shadow">
                  {headerTitle}
                </span>
                <span className="shrink-0 text-xs text-white/80 drop-shadow">
                  {activeStory.time}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMuted((prev) => !prev);
                }}
                aria-label={isMuted ? "Aktifkan suara" : "Bisukan suara"}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xs transition hover:bg-black/60"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPaused((prev) => !prev);
                }}
                aria-label={isPaused ? "Putar" : "Jeda"}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xs transition hover:bg-black/60"
              >
                {isPaused ? (
                  <Play className="h-4 w-4 fill-white" />
                ) : (
                  <Pause className="h-4 w-4 fill-white" />
                )}
              </button>

              {/* Tombol Titik 3 */}
              <div className="relative" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Opsi story"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xs transition hover:bg-black/60"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-10 z-40 w-40 overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900 py-1 shadow-xl">
                    {isOwner ? (
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleDelete}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-semibold text-red-500 transition hover:bg-neutral-800 disabled:opacity-50"
                      >
                        {deleting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                        <span>{deleting ? "Menghapus..." : "Hapus story"}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setMenuOpen(false)}
                        className="flex w-full items-center px-3.5 py-2.5 text-left text-xs font-medium text-neutral-300 transition hover:bg-neutral-800"
                      >
                        Tutup menu
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Gradasi atas */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-black/75 to-transparent" />

          {/* Gambar Story */}
          <img
            src={mediaSrc}
            alt={headerTitle}
            className="h-full w-full object-cover"
          />

          {/* Area Klik Kiri/Kanan (mobile) */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Sebelumnya"
            className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-pointer"
          />
          <button
            type="button"
            onClick={handleNext}
            aria-label="Berikutnya"
            className="absolute inset-y-0 right-0 z-10 w-1/3 cursor-pointer"
          />
        </div>

        {/* Tombol Panah Kanan */}
        <button
          type="button"
          onClick={handleNext}
          aria-label="Story berikutnya"
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105 sm:flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Kartu Pratinjau Sorotan Berikutnya (Desktop) */}
        <div className="hidden w-[180px] shrink-0 lg:flex lg:justify-start">
          {nextHighlight && (
            <button
              type="button"
              onClick={nextHighlight.onSelect}
              className="group relative aspect-[9/16] w-[150px] overflow-hidden rounded-2xl bg-neutral-900 opacity-55 transition hover:scale-105 hover:opacity-85"
            >
              <img
                src={nextHighlight.coverUrl}
                alt={nextHighlight.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 p-3 text-center">
                <span className="line-clamp-2 text-sm font-bold text-white">
                  {nextHighlight.title}
                </span>
                {nextHighlight.time && (
                  <span className="mt-1 text-xs text-neutral-300">
                    {nextHighlight.time}
                  </span>
                )}
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}