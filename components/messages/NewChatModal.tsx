"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";

import MessageAvatar from "./MessageAvatar";
import type { ProfileItem } from "./types";

interface NewChatModalProps {
  isOpen: boolean;
  members: ProfileItem[];
  onClose: () => void;
  onSelectMember: (memberId: string) => void;
}

export default function NewChatModal({
  isOpen,
  members,
  onClose,
  onSelectMember,
}: NewChatModalProps) {
  const [newChatSearch, setNewChatSearch] = useState("");

  const filteredModalMembers = useMemo(() => {
    const q = newChatSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.username.toLowerCase().includes(q) ||
        (m.full_name || "").toLowerCase().includes(q),
    );
  }, [members, newChatSearch]);

  if (!isOpen) return null;

  const handleClose = () => {
    setNewChatSearch("");
    onClose();
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
          <h3 className="text-sm font-bold text-black">Pesan Baru</h3>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup"
            className="rounded-full p-1 text-neutral-500 hover:bg-neutral-100 hover:text-black"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-neutral-200 px-5 py-2.5">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-black">Ke:</span>
            <input
              type="text"
              value={newChatSearch}
              onChange={(e) => setNewChatSearch(e.target.value)}
              placeholder="Cari nama atau username..."
              autoFocus
              className="flex-1 bg-transparent text-black placeholder:text-neutral-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto py-2">
          {filteredModalMembers.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-neutral-500">
              Tidak ada anggota keluarga yang cocok.
            </p>
          ) : (
            filteredModalMembers.map((member) => (
              <button
                key={member.id}
                type="button"
                onClick={() => {
                  onSelectMember(member.id);
                  handleClose();
                }}
                className="flex w-full items-center gap-3 px-5 py-2.5 text-left transition hover:bg-neutral-50"
              >
                <MessageAvatar
                  avatarUrl={member.avatar_url}
                  alt={member.username}
                  sizeClass="h-10 w-10"
                  iconClass="mt-1.5 h-8 w-8"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-black">
                    {member.full_name || member.username}
                  </p>
                  <p className="truncate text-xs text-neutral-500">
                    @{member.username}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}