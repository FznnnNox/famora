"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Image as ImageIcon,
  Info,
  Mic,
  Phone,
  Send,
  Smile,
  Square,
  Video,
  X,
} from "lucide-react";

import type {
  ChatPeerSettings,
  ChatThemeKey,
  DbMessage,
  ProfileItem,
} from "./types";

const VOICE_PREFIX = "__famora_voice__:";
const IMAGE_PREFIX = "__famora_img__:";

const THEME_BUBBLE_MAP: Record<ChatThemeKey, string> = {
  default: "bg-[#3797F0] text-white",
  ocean: "bg-gradient-to-br from-sky-500 to-blue-700 text-white",
  sunset: "bg-gradient-to-br from-orange-500 to-pink-600 text-white",
  forest: "bg-gradient-to-br from-emerald-500 to-teal-700 text-white",
  berry: "bg-gradient-to-br from-fuchsia-500 to-purple-700 text-white",
  mono: "bg-neutral-900 text-white",
};

interface ChatPaneProps {
  myId?: string;
  selectedMember: ProfileItem | null;
  activeMessages: DbMessage[];
  peerSettings: ChatPeerSettings;
  isDetailsOpen: boolean;
  draft: string;
  sending: boolean;
  uploadingMedia: boolean;
  onDraftChange: (value: string) => void;
  onSend: (e: React.FormEvent) => void;
  onSendImages: (files: File[], caption: string) => Promise<void> | void;
  onSendVoice: (blob: Blob) => Promise<void> | void;
  onBack: () => void;
  onOpenNewChat: () => void;
  onToggleDetails: () => void;
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function Avatar({
  src,
  name,
  size = "md",
}: {
  src?: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const sizeClass = {
    xs: "h-4 w-4 text-[9px]",
    sm: "h-7 w-7 text-xs",
    md: "h-9 w-9 text-sm",
    lg: "h-20 w-20 text-2xl",
  }[size];

  const initial = (name || "?").charAt(0).toUpperCase();

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-neutral-200 font-semibold text-neutral-600`}
    >
      {initial}
    </div>
  );
}

export default function ChatPane({
  myId,
  selectedMember,
  activeMessages,
  peerSettings,
  isDetailsOpen,
  draft,
  sending,
  uploadingMedia,
  onDraftChange,
  onSend,
  onSendImages,
  onSendVoice,
  onBack,
  onOpenNewChat,
  onToggleDetails,
}: ChatPaneProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [isRecording, setIsRecording] = useState(false);

  const previewUrls = useMemo(
    () => pendingFiles.map((file) => URL.createObjectURL(file)),
    [pendingFiles],
  );

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, selectedMember?.id]);

  // Index pesan terakhir yang dikirim oleh saya (untuk status "Terkirim" / "Dilihat")
  const lastMyMessageIndex = useMemo(() => {
    if (!myId) return -1;
    for (let i = activeMessages.length - 1; i >= 0; i--) {
      if (activeMessages[i].sender_id === myId) return i;
    }
    return -1;
  }, [activeMessages, myId]);

  const themeKey: ChatThemeKey = peerSettings?.theme || "default";
  const myBubbleColor = THEME_BUBBLE_MAP[themeKey] || THEME_BUBBLE_MAP.default;

  const displayName =
    peerSettings?.nickname ||
    selectedMember?.full_name ||
    selectedMember?.username ||
    "";

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setPendingFiles((prev) => [...prev, ...files]);
    }
    e.target.value = "";
  };

  const handleRemovePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingFiles.length > 0) {
      const filesToSend = [...pendingFiles];
      setPendingFiles([]);
      await onSendImages(filesToSend, draft.trim());
      return;
    }
    onSend(e);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        if (blob.size > 0) {
          await onSendVoice(blob);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Tidak dapat mengakses mikrofon:", err);
      alert("Izinkan akses mikrofon untuk merekam pesan suara.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Empty state jika belum ada percakapan dipilih
  if (!selectedMember) {
    return (
      <div className="hidden h-full flex-1 flex-col items-center justify-center bg-white px-6 text-center sm:flex">
        <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full border-2 border-neutral-900">
          <Send className="h-10 w-10 text-neutral-900" strokeWidth={1.5} />
        </div>
        <h2 className="text-xl font-semibold text-neutral-900">Pesan Anda</h2>
        <p className="mt-1 max-w-xs text-sm text-neutral-500">
          Kirim foto dan pesan pribadi ke anggota keluarga.
        </p>
        <button
          type="button"
          onClick={onOpenNewChat}
          className="mt-5 rounded-lg bg-[#0095F6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1877F2]"
        >
          Kirim pesan
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-1 flex-col bg-white">
      {/* Header Chat ala Instagram DM */}
      <header className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="rounded-full p-1 text-neutral-900 hover:bg-neutral-100 sm:hidden"
            aria-label="Kembali"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>

          <button
            type="button"
            onClick={onToggleDetails}
            className="flex min-w-0 items-center gap-3 text-left"
          >
            <Avatar
              src={selectedMember.avatar_url}
              name={displayName}
              size="md"
            />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold leading-tight text-neutral-900">
                {displayName}
              </p>
              <p className="truncate text-xs text-neutral-500">
                @{selectedMember.username}
              </p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            className="rounded-full p-2 text-neutral-900 transition hover:bg-neutral-100"
            aria-label="Panggilan suara"
          >
            <Phone className="h-5 w-5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className="rounded-full p-2 text-neutral-900 transition hover:bg-neutral-100"
            aria-label="Panggilan video"
          >
            <Video className="h-5 w-5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={onToggleDetails}
            className={`rounded-full p-2 transition hover:bg-neutral-100 ${
              isDetailsOpen ? "bg-neutral-100 text-neutral-900" : "text-neutral-900"
            }`}
            aria-label="Info obrolan"
          >
            <Info className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Area Daftar Pesan */}
      <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-5">
        {/* Profil ringkas di atas obrolan */}
        <div className="mb-8 flex flex-col items-center text-center">
          <Avatar
            src={selectedMember.avatar_url}
            name={displayName}
            size="lg"
          />
          <p className="mt-3 text-lg font-semibold text-neutral-900">
            {displayName}
          </p>
          <p className="text-sm text-neutral-500">
            @{selectedMember.username}
          </p>
        </div>

        {/* Bubbles */}
        <div className="flex flex-col">
          {activeMessages.map((msg, idx) => {
            const isMe = msg.sender_id === myId;
            const prevMsg = activeMessages[idx - 1];
            const nextMsg = activeMessages[idx + 1];

            const isSameAsPrev = prevMsg?.sender_id === msg.sender_id;
            const isSameAsNext = nextMsg?.sender_id === msg.sender_id;

            const content = msg.content.trim();
            const isVoice = content.startsWith(VOICE_PREFIX);
            const isImage = content.startsWith(IMAGE_PREFIX);

            const voiceUrl = isVoice ? content.slice(VOICE_PREFIX.length) : "";
            const imageUrl = isImage ? content.slice(IMAGE_PREFIX.length) : "";

            // Sudut bubble dikelompokkan seperti Instagram DM
            const roundedClass = isMe
              ? `rounded-[22px] ${isSameAsPrev ? "rounded-tr-md" : ""} ${
                  isSameAsNext ? "rounded-br-md" : ""
                }`
              : `rounded-[22px] ${isSameAsPrev ? "rounded-tl-md" : ""} ${
                  isSameAsNext ? "rounded-bl-md" : ""
                }`;

            const showReceipt = isMe && idx === lastMyMessageIndex;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? "items-end" : "items-start"} ${
                  isSameAsPrev ? "mt-0.5" : "mt-3"
                }`}
              >
                <div
                  className={`flex max-w-[75%] items-end gap-2 sm:max-w-[65%] ${
                    isMe ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  {/* Avatar lawan bicara hanya muncul di pesan terakhir dalam satu grup */}
                  {!isMe && (
                    <div className="w-7 shrink-0">
                      {!isSameAsNext && (
                        <Avatar
                          src={selectedMember.avatar_url}
                          name={displayName}
                          size="sm"
                        />
                      )}
                    </div>
                  )}

                  {/* Konten bubble */}
                  {isImage ? (
                    <img
                      src={imageUrl}
                      alt="Lampiran foto"
                      className="max-h-72 w-auto rounded-2xl border border-neutral-200 object-cover"
                    />
                  ) : isVoice ? (
                    <div
                      className={`${roundedClass} px-3 py-2 ${
                        isMe
                          ? myBubbleColor
                          : "bg-neutral-100 text-neutral-900"
                      }`}
                    >
                      <audio
                        src={voiceUrl}
                        controls
                        className="h-8 w-52 max-w-full"
                      />
                    </div>
                  ) : (
                    <div
                      title={formatTime(msg.created_at)}
                      className={`${roundedClass} break-words px-4 py-2 text-[14.5px] leading-snug ${
                        isMe
                          ? myBubbleColor
                          : "bg-[#EFEFEF] text-neutral-900"
                      }`}
                    >
                      {msg.content}
                    </div>
                  )}
                </div>

                {/* Status Instagram DM: hanya di pesan terakhir saya */}
                {showReceipt && (
                  <div className="mt-1 flex items-center gap-1 pr-1 text-[11px] font-medium text-neutral-400">
                    {msg.read_at ? (
                      <>
                        <span>Dilihat</span>
                        <Avatar
                          src={selectedMember.avatar_url}
                          name={displayName}
                          size="xs"
                        />
                      </>
                    ) : (
                      <span>Terkirim</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Preview gambar yang akan dikirim */}
      {previewUrls.length > 0 && (
        <div className="flex gap-2 overflow-x-auto border-t border-neutral-200 bg-neutral-50 px-4 py-2.5">
          {previewUrls.map((url, idx) => (
            <div key={url} className="relative h-16 w-16 shrink-0">
              <img
                src={url}
                alt={`Preview ${idx + 1}`}
                className="h-full w-full rounded-xl object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemovePendingFile(idx)}
                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-900 text-white"
                aria-label="Hapus gambar"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Composer / Input Pesan ala Instagram DM */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 bg-white px-3 py-2.5 sm:px-4"
      >
        <div className="flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-3 py-1.5">
          <button
            type="button"
            className="shrink-0 rounded-full p-1 text-neutral-800 hover:bg-neutral-100"
            aria-label="Emoji"
          >
            <Smile className="h-6 w-6" strokeWidth={1.75} />
          </button>

          <input
            type="text"
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            placeholder={
              isRecording ? "Merekam pesan suara..." : "Tulis pesan..."
            }
            disabled={isRecording || uploadingMedia}
            className="min-w-0 flex-1 bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none disabled:opacity-60"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />

          {draft.trim() || pendingFiles.length > 0 ? (
            <button
              type="submit"
              disabled={sending || uploadingMedia}
              className="shrink-0 px-2 py-1 text-sm font-semibold text-[#0095F6] transition hover:text-[#1877F2] disabled:opacity-50"
            >
              {sending || uploadingMedia ? "..." : "Kirim"}
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-1">
              {isRecording ? (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500 text-white"
                  aria-label="Hentikan rekaman"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={uploadingMedia}
                  className="rounded-full p-1 text-neutral-800 hover:bg-neutral-100 disabled:opacity-50"
                  aria-label="Rekam pesan suara"
                >
                  <Mic className="h-5 w-5" strokeWidth={1.75} />
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingMedia}
                className="rounded-full p-1 text-neutral-800 hover:bg-neutral-100 disabled:opacity-50"
                aria-label="Kirim gambar"
              >
                <ImageIcon className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}