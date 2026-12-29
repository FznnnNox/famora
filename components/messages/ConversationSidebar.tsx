"use client";

import { ChevronDown, Loader2, Search, SquarePen, X } from "lucide-react";

import MessageAvatar from "./MessageAvatar";
import type { ConversationItem, ProfileItem } from "./types";
import { formatTimeAgo } from "./utils";

interface ConversationSidebarProps {
  myProfile: ProfileItem | null;
  conversations: ConversationItem[];
  loading: boolean;
  selectedUserId: string | null;
  searchQuery: string;
  tab: "messages" | "requests";
  isHiddenOnMobile: boolean;
  onSearchChange: (value: string) => void;
  onTabChange: (tab: "messages" | "requests") => void;
  onSelectUser: (userId: string) => void;
  onOpenNewChat: () => void;
}

export default function ConversationSidebar({
  myProfile,
  conversations,
  loading,
  selectedUserId,
  searchQuery,
  tab,
  isHiddenOnMobile,
  onSearchChange,
  onTabChange,
  onSelectUser,
  onOpenNewChat,
}: ConversationSidebarProps) {
  return (
    <section
      className={`flex h-full w-full flex-col border-r border-neutral-200 bg-white sm:w-[340px] sm:shrink-0 lg:w-[380px] ${
        isHiddenOnMobile ? "hidden sm:flex" : "flex"
      }`}
    >
      {/* Header Username */}
      <div className="flex items-center justify-between px-5 pb-3 pt-6">
        <div className="flex items-center gap-1 text-xl font-bold tracking-tight text-black">
          <span>{myProfile?.username || "memuat..."}</span>
          <ChevronDown className="h-5 w-5" strokeWidth={2.2} />
        </div>

        <button
          type="button"
          onClick={onOpenNewChat}
          aria-label="Pesan baru"
          title="Pesan baru"
          className="rounded-lg p-1.5 text-black transition hover:bg-neutral-100"
        >
          <SquarePen className="h-6 w-6" strokeWidth={1.8} />
        </button>
      </div>

      {/* Kolom Pencarian */}
      <div className="px-5 pb-4">
        <div className="flex items-center gap-2.5 rounded-xl bg-neutral-100 px-3.5 py-2 text-sm text-neutral-600">
          <Search className="h-4 w-4 shrink-0 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari anggota keluarga"
            className="w-full bg-transparent text-sm text-black placeholder:text-neutral-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Hapus pencarian"
              className="text-neutral-400 hover:text-black"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Area Catatan */}
      <div className="px-5 pb-5 pt-2">
        <div className="inline-flex flex-col items-center">
          <div className="relative mb-2 rounded-2xl bg-white px-3 py-1.5 text-xs text-neutral-500 shadow-[0_2px_12px_rgba(0,0,0,0.08)]">
            Catatan...
            <span className="absolute -bottom-1.5 left-4 h-2.5 w-2.5 rounded-full bg-white shadow-xs" />
            <span className="absolute -bottom-2.5 left-6 h-1.5 w-1.5 rounded-full bg-white shadow-xs" />
          </div>

          <MessageAvatar
            avatarUrl={myProfile?.avatar_url}
            alt={myProfile?.username || "Catatanmu"}
            sizeClass="h-16 w-16"
            iconClass="mt-2 h-12 w-12"
          />
          <span className="mt-1.5 text-xs text-neutral-500">Catatanmu</span>
        </div>
      </div>

      {/* Header Daftar Pesan & Permintaan */}
      <div className="flex items-center justify-between px-5 pb-3">
        <button
          type="button"
          onClick={() => onTabChange("messages")}
          className={`text-sm font-bold ${
            tab === "messages" ? "text-black" : "text-neutral-500"
          }`}
        >
          Pesan
        </button>
        <button
          type="button"
          onClick={() => onTabChange("requests")}
          className={`text-sm font-semibold ${
            tab === "requests"
              ? "text-black"
              : "text-neutral-500 hover:text-black"
          }`}
        >
          Permintaan
        </button>
      </div>

      {/* List Percakapan */}
      <div className="no-scrollbar flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-neutral-400" />
          </div>
        ) : tab === "requests" ? (
          <div className="px-5 py-12 text-center text-sm text-neutral-500">
            Tidak ada permintaan pesan saat ini.
          </div>
        ) : conversations.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-neutral-500">
            {searchQuery
              ? "Anggota tidak ditemukan."
              : "Belum ada anggota keluarga lain."}
          </div>
        ) : (
          conversations.map(({ member, lastMsg, unreadCount }) => {
            const isSelected = member.id === selectedUserId;
            const displayName = member.full_name || member.username;
            const previewText = lastMsg
              ? lastMsg.sender_id === myProfile?.id
                ? `Kamu: ${lastMsg.content}`
                : lastMsg.content
              : "Mulai obrolan baru";

            return (
              <button
                key={member.id}
                type="button"
                onClick={() => onSelectUser(member.id)}
                className={`flex w-full items-center gap-3 px-5 py-2.5 text-left transition ${
                  isSelected ? "bg-neutral-100" : "hover:bg-neutral-50"
                }`}
              >
                <MessageAvatar
                  avatarUrl={member.avatar_url}
                  alt={displayName}
                  sizeClass="h-14 w-14"
                  iconClass="mt-2 h-10 w-10"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`truncate text-sm text-black ${
                        unreadCount > 0 ? "font-bold" : "font-medium"
                      }`}
                    >
                      {displayName}
                    </p>
                    {lastMsg && (
                      <span
                        className={`shrink-0 text-[11px] ${
                          unreadCount > 0
                            ? "font-semibold text-gray-600"
                            : "text-neutral-400"
                        }`}
                      >
                        {formatTimeAgo(lastMsg.created_at)}
                      </span>
                    )}
                  </div>

                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p
                      className={`truncate text-xs ${
                        unreadCount > 0
                          ? "font-semibold text-neutral-900"
                          : "text-neutral-500"
                      }`}
                    >
                      {previewText}
                    </p>

                    {unreadCount > 0 && (
                      <span className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-rose-400 px-1.5 text-[11px] font-bold leading-none text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}