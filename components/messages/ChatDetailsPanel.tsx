"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, BellOff, Check, X } from "lucide-react";

import MessageAvatar from "./MessageAvatar";
import type { ChatPeerSettings, ChatThemeKey, ProfileItem } from "./types";
import { CHAT_THEMES } from "./utils";

interface ChatDetailsPanelProps {
  member: ProfileItem;
  settings: ChatPeerSettings;
  deleting: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<ChatPeerSettings>) => void;
  onDeleteChat: () => Promise<void>;
}

type ActiveModal = "nickname" | "theme" | "report" | "delete" | null;

export default function ChatDetailsPanel({
  member,
  settings,
  deleting,
  onClose,
  onUpdateSettings,
  onDeleteChat,
}: ChatDetailsPanelProps) {
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [nicknameInput, setNicknameInput] = useState(settings.nickname || "");
  const [reportReason, setReportReason] = useState("Spam");
  const [reportSent, setReportSent] = useState(false);

  const displayName =
    settings.nickname?.trim() || member.full_name || member.username;
  const currentTheme: ChatThemeKey = settings.theme || "default";

  const openNicknameModal = () => {
    setNicknameInput(settings.nickname || "");
    setActiveModal("nickname");
  };

  const handleSaveNickname = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({ nickname: nicknameInput.trim() });
    setActiveModal(null);
  };

  const handleSelectTheme = (themeKey: ChatThemeKey) => {
    onUpdateSettings({ theme: themeKey });
    setActiveModal(null);
  };

  const handleConfirmDelete = async () => {
    await onDeleteChat();
    setActiveModal(null);
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    setReportSent(true);
    setTimeout(() => {
      setReportSent(false);
      setActiveModal(null);
    }, 1200);
  };

  return (
    <>
      <aside className="flex h-full w-full flex-col border-l border-neutral-200 bg-white lg:w-[320px] lg:shrink-0">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pb-5 pt-6">
          <h2 className="text-xl font-bold tracking-tight text-black">
            Detail
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail"
            className="rounded-full p-1 text-neutral-500 transition hover:bg-neutral-100 hover:text-black lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Toggle Bisukan Pesan */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 pb-5">
          <div className="flex items-center gap-3 text-sm font-medium text-black">
            {settings.muted ? (
              <BellOff className="h-5 w-5 text-black" strokeWidth={1.8} />
            ) : (
              <Bell className="h-5 w-5 text-black" strokeWidth={1.8} />
            )}
            <span>Bisukan pesan</span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={!!settings.muted}
            onClick={() => onUpdateSettings({ muted: !settings.muted })}
            className={`relative h-7 w-12 rounded-full transition ${
              settings.muted ? "bg-black" : "bg-neutral-300"
            }`}
          >
            <span
              className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                settings.muted ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>

        {/* Anggota */}
        <div className="border-b border-neutral-200 px-6 py-5">
          <h3 className="mb-4 text-sm font-bold text-black">Anggota</h3>
          <Link
            href={`/profile/${member.username}`}
            className="flex items-center gap-3 rounded-xl py-1 transition hover:bg-neutral-50"
          >
            <MessageAvatar
              avatarUrl={member.avatar_url}
              alt={member.username}
              sizeClass="h-12 w-12"
              iconClass="mt-2 h-9 w-9"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-black">
                {displayName}
              </p>
              <p className="truncate text-xs text-neutral-500">
                @{member.username}
              </p>
            </div>
          </Link>
        </div>

        {/* Menu Aksi */}
        <div className="flex flex-col py-2">
          <button
            type="button"
            onClick={openNicknameModal}
            className="flex items-center justify-between px-6 py-3.5 text-left text-sm font-medium text-black transition hover:bg-neutral-50"
          >
            <span>Nama panggilan</span>
            {settings.nickname && (
              <span className="max-w-[120px] truncate text-xs text-neutral-400">
                {settings.nickname}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveModal("theme")}
            className="flex items-center justify-between px-6 py-3.5 text-left text-sm font-medium text-black transition hover:bg-neutral-50"
          >
            <span>Tema</span>
            <span
              className={`h-4 w-4 rounded-full ${
                CHAT_THEMES.find((t) => t.key === currentTheme)?.swatchClass ||
                "bg-[#4A5DF9]"
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ blocked: !settings.blocked })}
            className="px-6 py-3.5 text-left text-sm font-medium text-black transition hover:bg-neutral-50"
          >
            {settings.blocked ? "Buka blokir" : "Blokir"}
          </button>

          <button
            type="button"
            onClick={() => setActiveModal("report")}
            className="px-6 py-3.5 text-left text-sm font-medium text-red-500 transition hover:bg-red-50"
          >
            Laporkan
          </button>

          <button
            type="button"
            onClick={() => setActiveModal("delete")}
            className="px-6 py-3.5 text-left text-sm font-medium text-red-500 transition hover:bg-red-50"
          >
            Hapus obrolan
          </button>
        </div>
      </aside>

      {/* Modal Nama Panggilan */}
      {activeModal === "nickname" && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <form
            onSubmit={handleSaveNickname}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
          >
            <h3 className="text-base font-bold text-black">Nama panggilan</h3>
            <p className="mt-1 text-xs text-neutral-500">
              Ubah nama panggilan untuk @{member.username} di obrolan ini.
            </p>
            <input
              type="text"
              value={nicknameInput}
              onChange={(e) => setNicknameInput(e.target.value)}
              placeholder={member.full_name || member.username}
              autoFocus
              className="mt-4 w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm text-black focus:border-black focus:outline-none"
            />
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Tema */}
      {activeModal === "theme" && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-black">Pilih tema</h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-full p-1 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              {CHAT_THEMES.map((theme) => {
                const isSelected = theme.key === currentTheme;
                return (
                  <button
                    key={theme.key}
                    type="button"
                    onClick={() => handleSelectTheme(theme.key)}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition ${
                      isSelected
                        ? "bg-neutral-100 font-semibold text-black"
                        : "text-neutral-700 hover:bg-neutral-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`h-6 w-6 rounded-full ${theme.swatchClass}`}
                      />
                      <span>{theme.label}</span>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-black" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal Laporkan */}
      {activeModal === "report" && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
          >
            <h3 className="text-base font-bold text-black">Laporkan obrolan</h3>
            {reportSent ? (
              <p className="py-6 text-center text-sm font-medium text-emerald-600">
                Laporan berhasil dikirim. Terima kasih.
              </p>
            ) : (
              <>
                <p className="mt-1 text-xs text-neutral-500">
                  Pilih alasan melaporkan @{member.username}:
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  {[
                    "Spam",
                    "Pelecehan atau intimidasi",
                    "Konten tidak pantas",
                    "Akun palsu",
                  ].map((reason) => (
                    <label
                      key={reason}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-neutral-800 hover:bg-neutral-50"
                    >
                      <input
                        type="radio"
                        name="report-reason"
                        checked={reportReason === reason}
                        onChange={() => setReportReason(reason)}
                        className="accent-black"
                      />
                      <span>{reason}</span>
                    </label>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="rounded-lg px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-red-500 px-4 py-2 text-xs font-semibold text-white hover:bg-red-600"
                  >
                    Kirim laporan
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}

      {/* Modal Hapus Obrolan */}
      {activeModal === "delete" && (
        <div
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
          >
            <h3 className="text-base font-bold text-black">Hapus obrolan?</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
              Seluruh riwayat pesan dengan @{member.username} akan dihapus secara
              permanen.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                disabled={deleting}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="rounded-lg bg-red-500 px-4 py-2 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50"
              >
                {deleting ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}