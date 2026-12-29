"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { EmojiStyle, Theme, type EmojiClickData } from "emoji-picker-react";
import {
  ArrowLeft,
  Image as ImageIcon,
  ImagePlus,
  Info,
  Loader2,
  Mic,
  Phone,
  Send,
  Smile,
  Square,
  Video,
  X,
} from "lucide-react";

import MessageAvatar from "./MessageAvatar";
import type { ChatPeerSettings, DbMessage, ProfileItem } from "./types";
import {
  extractImageUrl,
  extractVoiceUrl,
  formatClockTime,
  getChatTheme,
} from "./utils";

const EmojiPicker = dynamic(() => import("emoji-picker-react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[360px] w-[320px] items-center justify-center rounded-2xl border border-neutral-200 bg-white text-neutral-400">
      <Loader2 className="h-5 w-5 animate-spin" />
    </div>
  ),
});

interface StagedImage {
  id: string;
  file: File;
  previewUrl: string;
}

interface ChatPaneProps {
  myId: string | undefined;
  selectedMember: ProfileItem | null;
  activeMessages: DbMessage[];
  peerSettings: ChatPeerSettings;
  isDetailsOpen: boolean;
  draft: string;
  sending: boolean;
  uploadingMedia: boolean;
  onDraftChange: (value: string) => void;
  onSend: (e: React.FormEvent) => void;
  onSendImages: (files: File[], caption: string) => Promise<void>;
  onSendVoice: (blob: Blob) => Promise<void>;
  onBack: () => void;
  onOpenNewChat: () => void;
  onToggleDetails: () => void;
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
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const pickerButtonRef = useRef<HTMLButtonElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedMember?.id, activeMessages.length]);

  useEffect(() => {
    return () => {
      stagedImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isEmojiOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        pickerRef.current &&
        !pickerRef.current.contains(target) &&
        pickerButtonRef.current &&
        !pickerButtonRef.current.contains(target)
      ) {
        setIsEmojiOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isEmojiOpen]);

  const theme = getChatTheme(peerSettings.theme);
  const displayName = selectedMember
    ? peerSettings.nickname?.trim() ||
      selectedMember.full_name ||
      selectedMember.username
    : "";

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    const valid: StagedImage[] = [];
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        alert("Harap pilih file gambar (JPG, PNG, WEBP, atau GIF).");
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert("Ukuran gambar maksimal 5 MB per file.");
        continue;
      }
      valid.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }
    if (valid.length > 0) {
      setStagedImages((prev) => [...prev, ...valid]);
      setIsEmojiOpen(false);
    }
  };

  const handleRemoveStaged = (id: string) => {
    setStagedImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingMedia || sending) return;

    setIsEmojiOpen(false);

    if (stagedImages.length > 0) {
      const files = stagedImages.map((img) => img.file);
      const caption = draft.trim();
      await onSendImages(files, caption);
      stagedImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      setStagedImages([]);
      return;
    }

    onSend(e);
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const startRecording = async () => {
    if (isRecording || uploadingMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setIsEmojiOpen(false);
      setRecordingSec(0);
      timerRef.current = setInterval(() => {
        setRecordingSec((prev) => prev + 1);
      }, 1000);
    } catch {
      alert("Izin mikrofon ditolak atau perangkat tidak memiliki mikrofon.");
    }
  };

  const cancelRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach((track) => track.stop());
      };
      recorder.stop();
    }
    if (timerRef.current) clearInterval(timerRef.current);
    audioChunksRef.current = [];
    setIsRecording(false);
    setRecordingSec(0);
  };

  const stopAndSendRecording = async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") return;

    if (timerRef.current) clearInterval(timerRef.current);

    await new Promise<void>((resolve) => {
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach((track) => track.stop());
        resolve();
      };
      recorder.stop();
    });

    const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
    audioChunksRef.current = [];
    setIsRecording(false);
    setRecordingSec(0);

    if (blob.size > 0) {
      await onSendVoice(blob);
    }
  };

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    onDraftChange(draft + emojiData.emoji);
  };

  const canSend = stagedImages.length > 0 || draft.trim().length > 0;

  return (
    <section
      className={`flex h-full flex-1 flex-col bg-white ${
        selectedMember ? "flex" : "hidden sm:flex"
      }`}
    >
      {!selectedMember ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full border-2 border-black">
            <Send
              className="h-11 w-11 -translate-x-0.5 translate-y-0.5"
              strokeWidth={1.6}
            />
          </div>

          <h2 className="text-xl font-semibold text-black">Pesan Anda</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Kirim pesan ke anggota keluarga untuk memulai obrolan.
          </p>

          <button
            type="button"
            onClick={onOpenNewChat}
            className="mt-5 rounded-lg bg-[#4A5DF9] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#3B4EE0]"
          >
            Kirim pesan
          </button>
        </div>
      ) : (
        <>
          {/* Header Chat */}
          <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                aria-label="Kembali"
                className="rounded-lg p-1 text-black hover:bg-neutral-100 sm:hidden"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>

              <Link
                href={`/profile/${selectedMember.username}`}
                className="flex items-center gap-3"
              >
                <MessageAvatar
                  avatarUrl={selectedMember.avatar_url}
                  alt={selectedMember.username}
                  sizeClass="h-10 w-10"
                  iconClass="mt-1.5 h-8 w-8"
                />

                <div>
                  <p className="text-sm font-semibold text-black">
                    {displayName}
                  </p>
                  <p className="text-xs text-neutral-500">
                    @{selectedMember.username}
                  </p>
                </div>
              </Link>
            </div>

            <div className="flex items-center gap-1.5 text-black">
              <button
                type="button"
                aria-label="Telepon"
                className="rounded-lg p-2 hover:bg-neutral-100"
              >
                <Phone className="h-5 w-5" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                aria-label="Video call"
                className="rounded-lg p-2 hover:bg-neutral-100"
              >
                <Video className="h-5 w-5" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={onToggleDetails}
                aria-label="Info percakapan"
                aria-pressed={isDetailsOpen}
                className="rounded-lg p-2 transition hover:bg-neutral-100"
              >
                {isDetailsOpen ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black text-[11px] font-bold leading-none text-white">
                    i
                  </span>
                ) : (
                  <Info className="h-5 w-5" strokeWidth={1.8} />
                )}
              </button>
            </div>
          </header>

          {/* Isi Pesan */}
          <div className="no-scrollbar flex flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-5 sm:px-6">
            {activeMessages.length === 0 ? (
              <div className="my-auto flex flex-col items-center text-center">
                <MessageAvatar
                  avatarUrl={selectedMember.avatar_url}
                  alt={selectedMember.username}
                  sizeClass="h-20 w-20"
                  iconClass="mt-3 h-14 w-14"
                />
                <p className="mt-3 text-base font-bold text-black">
                  {displayName}
                </p>
                <p className="text-xs text-neutral-500">
                  @{selectedMember.username}
                </p>
                <p className="mt-2 text-xs text-neutral-400">
                  Belum ada pesan. Sapa sekarang untuk memulai obrolan.
                </p>
              </div>
            ) : (
              activeMessages.map((msg) => {
                const isMe = msg.sender_id === myId;
                const imageUrl = extractImageUrl(msg.content);
                const voiceUrl = extractVoiceUrl(msg.content);

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isMe ? "items-end" : "items-start"
                    }`}
                  >
                    {imageUrl ? (
                      <button
                        type="button"
                        onClick={() => setPreviewUrl(imageUrl)}
                        className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 transition hover:opacity-95"
                      >
                        <img
                          src={imageUrl}
                          alt="Gambar pesan"
                          className="max-h-72 max-w-[260px] object-cover sm:max-w-[300px]"
                        />
                      </button>
                    ) : voiceUrl ? (
                      <div
                        className={`rounded-2xl px-3 py-2 ${
                          isMe ? theme.bubbleClass : "bg-neutral-100"
                        }`}
                      >
                        <audio
                          controls
                          src={voiceUrl}
                          className="h-9 w-[220px] sm:w-[250px]"
                        />
                      </div>
                    ) : (
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-snug ${
                          isMe
                            ? theme.bubbleClass
                            : "bg-neutral-100 text-black"
                        }`}
                      >
                        {msg.content}
                      </div>
                    )}
                    <span className="mt-1 px-1 text-[10px] text-neutral-400">
                      {formatClockTime(msg.created_at)}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Pesan / Status Blokir */}
          {peerSettings.blocked ? (
            <div className="border-t border-neutral-200 px-4 py-4 text-center text-xs text-neutral-500 sm:px-6">
              Kamu telah memblokir @{selectedMember.username}. Buka blokir di
              menu Detail untuk mengirim pesan.
            </div>
          ) : (
            <form
              onSubmit={handleSubmitForm}
              className="relative px-4 py-3.5 sm:px-6"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Popover Emoji Picker */}
              {isEmojiOpen && (
                <div
                  ref={pickerRef}
                  className="absolute bottom-[calc(100%-6px)] left-4 z-30 overflow-hidden rounded-2xl shadow-xl sm:left-6"
                >
                  <EmojiPicker
                    onEmojiClick={handleEmojiClick}
                    emojiStyle={EmojiStyle.APPLE}
                    theme={Theme.LIGHT}
                    searchPlaceHolder="Cari emoji..."
                    width={320}
                    height={360}
                    previewConfig={{ showPreview: false }}
                    lazyLoadEmojis
                  />
                </div>
              )}

              {/* Container Utama Input */}
              <div
                className={`border border-neutral-300 bg-white transition ${
                  stagedImages.length > 0
                    ? "rounded-3xl p-3"
                    : "rounded-full px-4 py-2"
                }`}
              >
                {/* Preview Gambar Sebelum Dikirim */}
                {stagedImages.length > 0 && (
                  <div className="no-scrollbar mb-3 flex items-center gap-3 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Tambah gambar"
                      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-neutral-200/80 text-black transition hover:bg-neutral-300/80"
                    >
                      <ImagePlus className="h-6 w-6" strokeWidth={1.7} />
                    </button>

                    {stagedImages.map((img) => (
                      <div key={img.id} className="relative shrink-0">
                        <img
                          src={img.previewUrl}
                          alt="Pratinjau lampiran"
                          className="h-16 w-16 rounded-xl border border-neutral-200 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveStaged(img.id)}
                          aria-label="Hapus gambar"
                          className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-neutral-200 bg-white text-black shadow-sm transition hover:bg-neutral-100"
                        >
                          <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Baris Kontrol Input */}
                {isRecording ? (
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={cancelRecording}
                      aria-label="Batal rekam"
                      className="rounded-full p-1 text-neutral-500 transition hover:bg-neutral-100 hover:text-black"
                    >
                      <X className="h-5 w-5" />
                    </button>

                    <div className="flex flex-1 items-center gap-2 text-sm font-medium text-red-500">
                      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
                      <span>Merekam {formatDuration(recordingSec)}</span>
                    </div>

                    <button
                      type="button"
                      onClick={stopAndSendRecording}
                      disabled={uploadingMedia}
                      aria-label="Kirim pesan suara"
                      className="flex h-8 items-center gap-1.5 rounded-full bg-[#4A5DF9] px-3.5 text-xs font-semibold text-white transition hover:bg-[#3B4EE0] disabled:opacity-50"
                    >
                      <Square className="h-3 w-3 fill-white" />
                      <span>Kirim</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <button
                      ref={pickerButtonRef}
                      type="button"
                      onClick={() => setIsEmojiOpen((prev) => !prev)}
                      aria-label="Pilih emoji"
                      className="text-black transition hover:opacity-70"
                    >
                      <Smile className="h-5 w-5" strokeWidth={1.8} />
                    </button>

                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => onDraftChange(e.target.value)}
                      placeholder="Tulis pesan..."
                      className="flex-1 bg-transparent text-sm text-black placeholder:text-neutral-500 focus:outline-none"
                    />

                    {canSend ? (
                      <button
                        type="submit"
                        disabled={sending || uploadingMedia}
                        aria-label="Kirim pesan"
                        className="flex h-8 w-11 items-center justify-center rounded-full bg-[#4A5DF9] text-white transition hover:bg-[#3B4EE0] disabled:opacity-50"
                      >
                        {sending || uploadingMedia ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" strokeWidth={2} />
                        )}
                      </button>
                    ) : (
                      <div className="flex items-center gap-2.5 text-black">
                        <button
                          type="button"
                          disabled={uploadingMedia}
                          onClick={startRecording}
                          aria-label="Rekam pesan suara"
                          className="transition hover:opacity-70 disabled:opacity-50"
                        >
                          <Mic className="h-5 w-5" strokeWidth={1.8} />
                        </button>
                        <button
                          type="button"
                          disabled={uploadingMedia}
                          onClick={() => fileInputRef.current?.click()}
                          aria-label="Pilih gambar"
                          className="transition hover:opacity-70 disabled:opacity-50"
                        >
                          {uploadingMedia ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <ImageIcon className="h-5 w-5" strokeWidth={1.8} />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </form>
          )}
        </>
      )}

      {/* Lightbox Preview Gambar */}
      {previewUrl && (
        <div
          onClick={() => setPreviewUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <button
            type="button"
            onClick={() => setPreviewUrl(null)}
            aria-label="Tutup gambar"
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={previewUrl}
            alt="Pratinjau gambar"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] rounded-xl object-contain"
          />
        </div>
      )}
    </section>
  );
}