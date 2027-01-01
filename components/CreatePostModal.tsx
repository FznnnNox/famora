"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  MapPin,
  Maximize2,
  Smile,
  Trash2,
  User,
  UserPlus,
  X,
  ZoomIn,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { uploadFileWithProgress } from "@/lib/uploadWithProgress";
import { emitUploadProgress } from "@/components/UploadProgressBar";

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MediaItem {
  url: string;
  file: File;
  isVideo: boolean;
}

interface CurrentProfile {
  id: string;
  username: string;
  avatar_url: string | null;
}

type Step = "select" | "crop" | "edit" | "share";
type AspectRatio = "original" | "1:1" | "4:5" | "16:9";

interface FilterPreset {
  name: string;
  css: string;
}

const MAX_CAPTION_LENGTH = 2200;
const MAX_VIDEO_SIZE_MB = 50;
const MAX_IMAGE_SIZE_MB = 10;

const FILTER_PRESETS: FilterPreset[] = [
  { name: "Asli", css: "none" },
  {
    name: "Aden",
    css: "hue-rotate(-20deg) contrast(0.9) saturate(0.85) brightness(1.15)",
  },
  { name: "Clarendon", css: "contrast(1.2) saturate(1.35)" },
  {
    name: "Crema",
    css: "sepia(0.2) contrast(0.95) brightness(1.05) saturate(0.9)",
  },
  {
    name: "Gingham",
    css: "brightness(1.05) hue-rotate(-10deg) contrast(0.95)",
  },
  { name: "Juno", css: "contrast(1.15) saturate(1.4) sepia(0.1)" },
  { name: "Lark", css: "contrast(0.9) brightness(1.1) saturate(1.1)" },
  { name: "Moon", css: "grayscale(1) contrast(1.1) brightness(1.1)" },
  {
    name: "Reyes",
    css: "sepia(0.22) brightness(1.1) contrast(0.85) saturate(0.75)",
  },
];

const ASPECT_CLASS: Record<AspectRatio, string> = {
  original: "aspect-auto",
  "1:1": "aspect-square",
  "4:5": "aspect-[4/5]",
  "16:9": "aspect-video",
};

export default function CreatePostModal({
  isOpen,
  onClose,
}: CreatePostModalProps) {
  const addInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("select");
  const [profile, setProfile] = useState<CurrentProfile | null>(null);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Crop state
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("1:1");
  const [zoom, setZoom] = useState(1);
  const [showAspectMenu, setShowAspectMenu] = useState(false);
  const [showZoomSlider, setShowZoomSlider] = useState(false);

  // Edit state
  const [editTab, setEditTab] = useState<"filters" | "adjustments">("filters");
  const [selectedFilter, setSelectedFilter] = useState("Asli");
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);

  // Share state
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [collaborators, setCollaborators] = useState("");
  const [aiLabel, setAiLabel] = useState(false);
  const [showAccessibility, setShowAccessibility] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [altText, setAltText] = useState("");
  const [hideLikes, setHideLikes] = useState(false);
  const [turnOffComments, setTurnOffComments] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const loadProfile = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data } = await supabase
        .from("profiles")
        .select("id, username, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      setProfile({
        id: user.id,
        username: data?.username || user.email?.split("@")[0] || "user",
        avatar_url: data?.avatar_url || null,
      });
    };

    loadProfile();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) handleRequestClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, submitting, media.length]);

  const combinedFilterCss = useMemo(() => {
    const preset =
      FILTER_PRESETS.find((f) => f.name === selectedFilter)?.css || "none";
    const adj = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    return preset === "none" ? adj : `${preset} ${adj}`;
  }, [selectedFilter, brightness, contrast, saturation]);

  if (!isOpen) return null;

  const resetForm = () => {
    media.forEach((item) => URL.revokeObjectURL(item.url));
    setStep("select");
    setMedia([]);
    setCurrentSlide(0);
    setAspectRatio("1:1");
    setZoom(1);
    setShowAspectMenu(false);
    setShowZoomSlider(false);
    setEditTab("filters");
    setSelectedFilter("Asli");
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setCaption("");
    setLocation("");
    setCollaborators("");
    setAiLabel(false);
    setShowAccessibility(false);
    setShowAdvanced(false);
    setAltText("");
    setHideLikes(false);
    setTurnOffComments(false);
    setShowDiscardConfirm(false);
    setErrorMsg(null);
  };

  const handleRequestClose = () => {
    if (submitting) return;
    if (media.length > 0) {
      setShowDiscardConfirm(true);
    } else {
      resetForm();
      onClose();
    }
  };

  const handleConfirmDiscard = () => {
    resetForm();
    onClose();
  };

  const validateFile = (file: File): string | null => {
    const isVideo = file.type.startsWith("video/");
    if (!file.type.startsWith("image/") && !isVideo) {
      return `Format "${file.name}" tidak didukung. Pilih foto atau video MP4/WebM/MOV.`;
    }
    const maxBytes =
      (isVideo ? MAX_VIDEO_SIZE_MB : MAX_IMAGE_SIZE_MB) * 1024 * 1024;
    if (file.size > maxBytes) {
      return isVideo
        ? `Ukuran video "${file.name}" melebihi ${MAX_VIDEO_SIZE_MB} MB.`
        : `Ukuran foto "${file.name}" melebihi ${MAX_IMAGE_SIZE_MB} MB.`;
    }
    return null;
  };

  const processAddedFiles = (files: File[]) => {
    if (files.length === 0) return;

    const validItems: MediaItem[] = [];
    for (const file of files) {
      const validationError = validateFile(file);
      if (validationError) {
        setErrorMsg(validationError);
        return;
      }
      validItems.push({
        url: URL.createObjectURL(file),
        file,
        isVideo: file.type.startsWith("video/"),
      });
    }

    setMedia((prev) => {
      const updated = [...prev, ...validItems];
      setCurrentSlide(updated.length - 1);
      return updated;
    });
    setErrorMsg(null);
    if (step === "select") setStep("crop");
  };

  const handleAddFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    processAddedFiles(Array.from(e.target.files || []));
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    processAddedFiles(Array.from(e.dataTransfer.files || []));
  };

  const handleReplaceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateFile(file);
    if (validationError) {
      setErrorMsg(validationError);
      e.target.value = "";
      return;
    }

    const newUrl = URL.createObjectURL(file);
    const isVideo = file.type.startsWith("video/");
    setMedia((prev) =>
      prev.map((item, idx) => {
        if (idx !== currentSlide) return item;
        URL.revokeObjectURL(item.url);
        return { url: newUrl, file, isVideo };
      }),
    );
    setErrorMsg(null);
    e.target.value = "";
  };

  const handleRemoveCurrent = () => {
    setMedia((prev) => {
      const target = prev[currentSlide];
      if (target) URL.revokeObjectURL(target.url);
      const next = prev.filter((_, idx) => idx !== currentSlide);
      setCurrentSlide((curr) =>
        next.length === 0 ? 0 : curr >= next.length ? next.length - 1 : curr,
      );
      if (next.length === 0) setStep("select");
      return next;
    });
  };

  const hasImage = media.some((m) => !m.isVideo);

  const handleBack = () => {
    if (step === "crop") {
      setShowDiscardConfirm(true);
    } else if (step === "edit") {
      setStep("crop");
    } else if (step === "share") {
      setStep(hasImage ? "edit" : "crop");
    }
  };

  const handleNext = () => {
    setShowAspectMenu(false);
    setShowZoomSlider(false);
    if (step === "crop") {
      setStep(hasImage ? "edit" : "share");
    } else if (step === "edit") {
      setStep("share");
    }
  };

  const handleSubmit = async () => {
    if (submitting || media.length === 0) return;
    setSubmitting(true);
    setErrorMsg(null);

    const itemsToUpload = media.map((item) => ({
      file: item.file,
      isVideo: item.isVideo,
    }));
    const captionToSave = caption.trim() || null;

    const firstItem = itemsToUpload[0];
    const thumbnailUrl = !firstItem.isVideo
      ? URL.createObjectURL(firstItem.file)
      : null;

    // Tutup modal langsung agar user bisa melihat progress bar di atas Feed
    resetForm();
    setSubmitting(false);
    onClose();

    emitUploadProgress({
      visible: true,
      progress: 0,
      status: "uploading",
      thumbnailUrl,
    });

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("Sesi login tidak ditemukan. Silakan login ulang.");
      }

      const uploadedUrls: string[] = [];
      const totalFiles = itemsToUpload.length;

      for (let i = 0; i < totalFiles; i++) {
        const item = itemsToUpload[i];
        const defaultExt = item.isVideo ? "mp4" : "jpg";
        const ext = item.file.name.split(".").pop()?.toLowerCase() || defaultExt;
        const filePath = `${user.id}/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}.${ext}`;

        const publicUrl = await uploadFileWithProgress({
          bucket: "posts",
          path: filePath,
          file: item.file,
          onProgress: (filePercent) => {
            const overall = Math.round(
              ((i + filePercent / 100) / totalFiles) * 100,
            );
            emitUploadProgress({
              visible: true,
              progress: overall,
              status: "uploading",
              thumbnailUrl,
            });
          },
        });

        uploadedUrls.push(publicUrl);
      }

      emitUploadProgress({
        visible: true,
        progress: 100,
        status: "saving",
        thumbnailUrl,
      });

      const { error: insertError } = await supabase.from("posts").insert({
        user_id: user.id,
        caption: captionToSave,
        media_urls: uploadedUrls,
      });

      if (insertError) {
        throw new Error(`Gagal menyimpan postingan: ${insertError.message}`);
      }

      window.dispatchEvent(new Event("famora:post-created"));
      emitUploadProgress({
        visible: true,
        progress: 100,
        status: "done",
        thumbnailUrl,
      });

      setTimeout(() => {
        emitUploadProgress({
          visible: false,
          progress: 0,
          status: "uploading",
          thumbnailUrl: null,
        });
        if (thumbnailUrl) URL.revokeObjectURL(thumbnailUrl);
      }, 2000);
    } catch (err) {
      emitUploadProgress({
        visible: true,
        progress: 0,
        status: "error",
        thumbnailUrl,
        errorMessage:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat posting.",
      });

      setTimeout(() => {
        emitUploadProgress({
          visible: false,
          progress: 0,
          status: "uploading",
          thumbnailUrl: null,
        });
        if (thumbnailUrl) URL.revokeObjectURL(thumbnailUrl);
      }, 4500);
    }
  };

  const renderAvatar = () => {
    if (profile?.avatar_url) {
      return (
        <img
          src={profile.avatar_url}
          alt={profile.username}
          className="h-7 w-7 shrink-0 rounded-full border border-neutral-200 object-cover"
        />
      );
    }
    return (
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-neutral-500">
        <User className="mt-1 h-5 w-5 fill-neutral-500 stroke-none" />
      </div>
    );
  };

  const currentItem = media[currentSlide];
  const isWideStep = step === "edit" || step === "share";

  const headerTitle =
    step === "crop"
      ? "Pangkas"
      : step === "edit"
        ? "Edit"
        : media.some((m) => m.isVideo)
          ? "Buat Reel baru"
          : "Buat postingan baru";

  return (
    <>
      <div
        role="dialog"
        aria-label="Buat postingan baru"
        onClick={handleRequestClose}
        className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 sm:p-4"
      >
        {/* Tombol Close di pojok kanan atas (khusus Desktop) */}
        <button
          type="button"
          onClick={handleRequestClose}
          aria-label="Tutup"
          className="fixed right-5 top-5 z-[95] hidden rounded-full p-2 text-white transition hover:bg-white/10 sm:block"
        >
          <X className="h-6 w-6" strokeWidth={2} />
        </button>

        <div
          onClick={(e) => e.stopPropagation()}
          className={`flex h-dvh w-full flex-col overflow-hidden bg-white transition-all duration-200 sm:h-auto sm:max-h-[88vh] sm:rounded-2xl sm:shadow-2xl ${
            isWideStep ? "sm:max-w-[880px]" : "sm:max-w-[540px]"
          }`}
        >
          <input
            ref={addInputRef}
            type="file"
            accept="image/*,video/mp4,video/webm,video/quicktime"
            multiple
            onClick={(e) => e.stopPropagation()}
            onChange={handleAddFiles}
            className="hidden"
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept="image/*,video/mp4,video/webm,video/quicktime"
            onClick={(e) => e.stopPropagation()}
            onChange={handleReplaceFile}
            className="hidden"
          />

          {/* Header */}
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-neutral-200 px-4">
            <div className="flex w-24 items-center justify-start">
              {step === "select" ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleRequestClose}
                  className="text-sm font-medium text-neutral-700 transition hover:text-black disabled:opacity-50 sm:hidden"
                >
                  Batal
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleBack}
                  aria-label="Kembali"
                  className="-ml-1 rounded-full p-1 text-neutral-900 hover:bg-neutral-100 disabled:opacity-50"
                >
                  <ArrowLeft className="h-6 w-6" strokeWidth={2} />
                </button>
              )}
            </div>

            <h2 className="truncate text-[15px] font-semibold text-neutral-900">
              {headerTitle}
            </h2>

            <div className="flex w-24 items-center justify-end">
              {(step === "crop" || step === "edit") && media.length > 0 && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="text-sm font-semibold text-[#0095F6] transition hover:text-[#1877F2]"
                >
                  Selanjutnya
                </button>
              )}

              {step === "share" && (
                <button
                  type="button"
                  disabled={submitting || media.length === 0}
                  onClick={handleSubmit}
                  className="flex items-center gap-1.5 text-sm font-semibold text-[#0095F6] transition hover:text-[#1877F2] disabled:opacity-40"
                >
                  {submitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Bagikan
                </button>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="shrink-0 border-b border-red-200 bg-red-50 px-5 py-2 text-center text-xs font-medium text-red-600">
              {errorMsg}
            </div>
          )}

          {/* Step 1: Select Media */}
          {step === "select" && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-1 flex-col items-center justify-center px-6 py-16 text-center transition-colors sm:min-h-[460px] ${
                isDragging ? "bg-blue-50/70" : "bg-white"
              }`}
            >
              <div className="mb-4 flex items-center justify-center text-neutral-900">
                <ImageIcon className="h-16 w-16" strokeWidth={1.2} />
              </div>
              <p className="text-xl font-normal text-neutral-900">
                Seret foto dan video ke sini
              </p>
              <p className="mt-1.5 max-w-xs text-xs text-neutral-500">
                Mendukung foto (maks. {MAX_IMAGE_SIZE_MB} MB) dan video Reels
                MP4/WebM/MOV (maks. {MAX_VIDEO_SIZE_MB} MB).
              </p>
              <button
                type="button"
                onClick={() => addInputRef.current?.click()}
                className="mt-5 rounded-lg bg-[#0095F6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1877F2]"
              >
                Pilih dari komputer
              </button>
            </div>
          )}

          {/* Step 2: Crop */}
          {step === "crop" && currentItem && (
            <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-neutral-100 sm:h-[500px]">
              <div
                className={`relative flex max-h-full w-full items-center justify-center overflow-hidden bg-black ${ASPECT_CLASS[aspectRatio]}`}
              >
                {currentItem.isVideo ? (
                  <video
                    src={currentItem.url}
                    controls
                    playsInline
                    loop
                    muted
                    className="h-full w-full object-contain"
                    style={{ transform: `scale(${zoom})` }}
                  />
                ) : (
                  <img
                    src={currentItem.url}
                    alt="Pratinjau postingan"
                    className="h-full w-full object-cover transition-transform duration-150"
                    style={{ transform: `scale(${zoom})` }}
                  />
                )}
              </div>

              {currentItem.isVideo && (
                <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">
                  Reel
                </span>
              )}

              {/* Navigasi Carousel */}
              {media.length > 1 && (
                <>
                  <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
                    {currentSlide + 1}/{media.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentSlide(
                        (prev) => (prev - 1 + media.length) % media.length,
                      )
                    }
                    aria-label="Media sebelumnya"
                    className="absolute left-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentSlide((prev) => (prev + 1) % media.length)
                    }
                    aria-label="Media berikutnya"
                    className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}

              {/* Popover Rasio */}
              {showAspectMenu && (
                <div className="absolute bottom-14 left-3 z-20 flex w-28 flex-col overflow-hidden rounded-xl bg-black/80 text-white backdrop-blur-md">
                  {(["original", "1:1", "4:5", "16:9"] as AspectRatio[]).map(
                    (ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => {
                          setAspectRatio(ratio);
                          setShowAspectMenu(false);
                        }}
                        className={`px-3 py-2 text-left text-xs font-medium transition hover:bg-white/10 ${
                          aspectRatio === ratio
                            ? "text-[#0095F6]"
                            : "text-white"
                        }`}
                      >
                        {ratio === "original" ? "Asli" : ratio}
                      </button>
                    ),
                  )}
                </div>
              )}

              {/* Slider Zoom */}
              {showZoomSlider && (
                <div className="absolute bottom-14 left-14 z-20 flex items-center rounded-lg bg-black/80 px-3 py-2 backdrop-blur-md">
                  <input
                    type="range"
                    min={1}
                    max={2}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="h-1 w-28 accent-white"
                  />
                </div>
              )}

              {/* Kontrol Bawah */}
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAspectMenu((prev) => !prev);
                      setShowZoomSlider(false);
                    }}
                    aria-label="Pilih rasio"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black/80"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowZoomSlider((prev) => !prev);
                      setShowAspectMenu(false);
                    }}
                    aria-label="Zoom"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black/80"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => replaceInputRef.current?.click()}
                    aria-label="Ganti media"
                    title="Ganti media"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black/80"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => addInputRef.current?.click()}
                    aria-label="Tambah media"
                    title="Tambah media"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black/80"
                  >
                    <ImagePlus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveCurrent}
                    aria-label="Hapus media ini"
                    title="Hapus media ini"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600/90 text-white transition hover:bg-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3 & 4: Edit & Share */}
          {(step === "edit" || step === "share") && currentItem && (
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto sm:h-[520px] sm:flex-row sm:overflow-hidden">
              {/* Preview Kiri */}
              <div className="relative flex w-full shrink-0 items-center justify-center overflow-hidden bg-neutral-100 sm:h-full sm:flex-1">
                <div
                  className={`relative flex max-h-[360px] w-full items-center justify-center overflow-hidden bg-black sm:max-h-full ${ASPECT_CLASS[aspectRatio]}`}
                >
                  {currentItem.isVideo ? (
                    <video
                      src={currentItem.url}
                      controls
                      playsInline
                      loop
                      muted
                      className="h-full w-full object-contain"
                      style={{ transform: `scale(${zoom})` }}
                    />
                  ) : (
                    <img
                      src={currentItem.url}
                      alt="Pratinjau postingan"
                      className="h-full w-full object-cover transition-all duration-150"
                      style={{
                        transform: `scale(${zoom})`,
                        filter: combinedFilterCss,
                      }}
                    />
                  )}
                </div>

                {media.length > 1 && (
                  <>
                    <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
                      {currentSlide + 1}/{media.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentSlide(
                          (prev) => (prev - 1 + media.length) % media.length,
                        )
                      }
                      aria-label="Media sebelumnya"
                      className="absolute left-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentSlide((prev) => (prev + 1) % media.length)
                      }
                      aria-label="Media berikutnya"
                      className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              {/* Panel Kanan: Edit */}
              {step === "edit" && (
                <div className="flex w-full shrink-0 flex-col border-t border-neutral-200 bg-white sm:w-[340px] sm:border-l sm:border-t-0">
                  <div className="flex border-b border-neutral-200">
                    <button
                      type="button"
                      onClick={() => setEditTab("filters")}
                      className={`flex-1 py-3 text-sm font-semibold transition ${
                        editTab === "filters"
                          ? "border-b border-neutral-900 text-neutral-900"
                          : "text-neutral-400"
                      }`}
                    >
                      Filter
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditTab("adjustments")}
                      className={`flex-1 py-3 text-sm font-semibold transition ${
                        editTab === "adjustments"
                          ? "border-b border-neutral-900 text-neutral-900"
                          : "text-neutral-400"
                      }`}
                    >
                      Penyesuaian
                    </button>
                  </div>

                  {editTab === "filters" ? (
                    <div className="grid grid-cols-3 gap-3 overflow-y-auto p-4">
                      {FILTER_PRESETS.map((preset) => {
                        const isActive = selectedFilter === preset.name;
                        const thumbUrl =
                          media.find((m) => !m.isVideo)?.url || currentItem.url;
                        return (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => setSelectedFilter(preset.name)}
                            className="flex flex-col items-center gap-1.5"
                          >
                            <div
                              className={`aspect-square w-full overflow-hidden rounded-md border-2 transition ${
                                isActive
                                  ? "border-[#0095F6]"
                                  : "border-transparent"
                              }`}
                            >
                              <img
                                src={thumbUrl}
                                alt={preset.name}
                                className="h-full w-full object-cover"
                                style={{ filter: preset.css }}
                              />
                            </div>
                            <span
                              className={`text-xs ${
                                isActive
                                  ? "font-semibold text-[#0095F6]"
                                  : "text-neutral-600"
                              }`}
                            >
                              {preset.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-5 overflow-y-auto p-4">
                      {[
                        {
                          label: "Kecerahan",
                          value: brightness,
                          setter: setBrightness,
                        },
                        {
                          label: "Kontras",
                          value: contrast,
                          setter: setContrast,
                        },
                        {
                          label: "Saturasi",
                          value: saturation,
                          setter: setSaturation,
                        },
                      ].map((item) => (
                        <div key={item.label} className="flex flex-col gap-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-neutral-800">
                              {item.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => item.setter(100)}
                              className="text-xs text-neutral-400 hover:text-[#0095F6]"
                            >
                              {item.value - 100}
                            </button>
                          </div>
                          <input
                            type="range"
                            min={50}
                            max={150}
                            value={item.value}
                            onChange={(e) => item.setter(Number(e.target.value))}
                            className="h-1 w-full accent-neutral-900"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Panel Kanan: Share */}
              {step === "share" && (
                <div className="flex w-full shrink-0 flex-col overflow-y-auto border-t border-neutral-200 bg-white sm:w-[340px] sm:border-l sm:border-t-0">
                  <div className="border-b border-neutral-200 p-4">
                    <div className="mb-3 flex items-center gap-3">
                      {renderAvatar()}
                      <span className="truncate text-sm font-semibold text-neutral-900">
                        {profile?.username || "Memuat..."}
                      </span>
                    </div>

                    <textarea
                      value={caption}
                      onChange={(e) =>
                        setCaption(e.target.value.slice(0, MAX_CAPTION_LENGTH))
                      }
                      placeholder="Tulis keterangan..."
                      rows={5}
                      className="w-full resize-none bg-transparent text-sm leading-relaxed text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
                    />
                    <div className="mt-2 flex items-center justify-between text-neutral-400">
                      <Smile className="h-5 w-5" />
                      <span className="text-xs">
                        {caption.length.toLocaleString("id-ID")}/
                        {MAX_CAPTION_LENGTH.toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Tambahkan lokasi"
                      className="w-full bg-transparent text-sm text-neutral-900 placeholder:text-neutral-500 focus:outline-none"
                    />
                    <MapPin
                      className="ml-2 h-4 w-4 shrink-0 text-neutral-700"
                      strokeWidth={1.8}
                    />
                  </div>

                  <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
                    <input
                      type="text"
                      value={collaborators}
                      onChange={(e) => setCollaborators(e.target.value)}
                      placeholder="Tambahkan kolaborator"
                      className="w-full bg-transparent text-sm text-neutral-900 placeholder:text-neutral-500 focus:outline-none"
                    />
                    <UserPlus
                      className="ml-2 h-4 w-4 shrink-0 text-neutral-700"
                      strokeWidth={1.8}
                    />
                  </div>

                  <div className="border-b border-neutral-200 px-4 py-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-neutral-900">
                        Tambahkan label AI
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={aiLabel}
                        onClick={() => setAiLabel((prev) => !prev)}
                        className={`relative h-6 w-11 rounded-full transition-colors ${
                          aiLabel ? "bg-[#0095F6]" : "bg-neutral-300"
                        }`}
                      >
                        <span
                          className={`block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                            aiLabel ? "translate-x-5" : "translate-x-0.5"
                          }`}
                        />
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                      Label ini diperlukan untuk foto atau video realistis yang
                      dibuat dengan AI. Anggota keluarga akan melihatnya di
                      postingan Anda.
                    </p>
                  </div>

                  <div className="border-b border-neutral-200">
                    <button
                      type="button"
                      onClick={() => setShowAccessibility((prev) => !prev)}
                      className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-neutral-900"
                    >
                      <span>Aksesibilitas</span>
                      {showAccessibility ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                    {showAccessibility && (
                      <div className="px-4 pb-3">
                        <input
                          type="text"
                          value={altText}
                          onChange={(e) => setAltText(e.target.value)}
                          placeholder="Tulis teks alternatif..."
                          className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs focus:border-neutral-400 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setShowAdvanced((prev) => !prev)}
                      className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-neutral-900"
                    >
                      <span>Pengaturan lanjutan</span>
                      {showAdvanced ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                    {showAdvanced && (
                      <div className="flex flex-col gap-3 px-4 pb-4">
                        <label className="flex items-center justify-between text-xs text-neutral-700">
                          <span>Sembunyikan jumlah suka dan tayangan</span>
                          <input
                            type="checkbox"
                            checked={hideLikes}
                            onChange={(e) => setHideLikes(e.target.checked)}
                            className="h-4 w-4 accent-[#0095F6]"
                          />
                        </label>
                        <label className="flex items-center justify-between text-xs text-neutral-700">
                          <span>Nonaktifkan komentar</span>
                          <input
                            type="checkbox"
                            checked={turnOffComments}
                            onChange={(e) =>
                              setTurnOffComments(e.target.checked)
                            }
                            className="h-4 w-4 accent-[#0095F6]"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal Konfirmasi Buang Postingan */}
      {showDiscardConfirm && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4"
          onClick={() => setShowDiscardConfirm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] overflow-hidden rounded-2xl bg-white text-center shadow-2xl"
          >
            <div className="px-6 py-6">
              <h3 className="text-lg font-semibold text-neutral-900">
                Buang postingan?
              </h3>
              <p className="mt-1 text-sm text-neutral-500">
                Jika kamu keluar, perubahanmu tidak akan disimpan.
              </p>
            </div>
            <button
              type="button"
              onClick={handleConfirmDiscard}
              className="w-full border-t border-neutral-200 py-3 text-sm font-bold text-red-600 transition hover:bg-neutral-50"
            >
              Buang
            </button>
            <button
              type="button"
              onClick={() => setShowDiscardConfirm(false)}
              className="w-full border-t border-neutral-200 py-3 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </>
  );
}