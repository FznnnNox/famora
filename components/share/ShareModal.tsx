"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronRight,
  Link2,
  Loader2,
  Mail,
  MessageCircle,
  Search,
  Send,
  Share2,
  User,
  X,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

export interface ShareTargetUser {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
}

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: string | null;
  caption?: string | null;
  authorUsername?: string | null;
  myId?: string | null;
  shareUrl?: string;
}

export default function ShareModal({
  isOpen,
  onClose,
  postId,
  caption,
  authorUsername,
  myId,
  shareUrl,
}: ShareModalProps) {
  const [users, setUsers] = useState<ShareTargetUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const actionsScrollRef = useRef<HTMLDivElement>(null);

  const resolvedUrl = useMemo(() => {
    if (shareUrl) return shareUrl;
    if (typeof window === "undefined" || !postId) return "";
    return `${window.location.origin}/?post=${postId}`;
  }, [shareUrl, postId]);

  const shareText = useMemo(() => {
    const owner = authorUsername ? `@${authorUsername}` : "Famora";
    const snippet = caption?.trim() ? ` - "${caption.trim().slice(0, 80)}"` : "";
    return `Lihat postingan dari ${owner} di Famora${snippet}`;
  }, [authorUsername, caption]);

  // Ambil daftar pengguna dari Supabase saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    const fetchUsers = async () => {
      setLoading(true);
      const supabase = createClient();
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, full_name, avatar_url")
        .order("username", { ascending: true })
        .limit(40);

      if (!active) return;

      if (error) {
        console.error("Gagal memuat daftar pengguna:", error.message);
        setUsers([]);
      } else if (data) {
        const filteredSelf = myId
          ? data.filter((u) => u.id !== myId)
          : data;
        setUsers(filteredSelf as ShareTargetUser[]);
      }
      setLoading(false);
    };

    fetchUsers();

    return () => {
      active = false;
    };
  }, [isOpen, myId]);

  // Reset state saat modal ditutup & support tombol Escape
  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setSelectedIds([]);
      setNote("");
      setCopied(false);
      setSentNotice(null);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        (u.full_name || "").toLowerCase().includes(q),
    );
  }, [users, query]);

  const toggleSelect = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  const handleCopyLink = async () => {
    if (!resolvedUrl) return;
    try {
      await navigator.clipboard.writeText(resolvedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = resolvedUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSendInternal = () => {
    if (selectedIds.length === 0) return;
    // Hubungkan ke tabel messages/DM Supabase di sini jika fitur pesan sudah aktif
    setSentNotice(`Terkirim ke ${selectedIds.length} akun`);
    setSelectedIds([]);
    setNote("");
    setTimeout(() => {
      setSentNotice(null);
      onClose();
    }, 1000);
  };

  const handleScrollActions = () => {
    actionsScrollRef.current?.scrollBy({ left: 180, behavior: "smooth" });
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: "Famora",
        text: shareText,
        url: resolvedUrl,
      });
    } catch {
      // Pengguna membatalkan dialog share
    }
  };

  if (!isOpen || !postId) return null;

  const encodedUrl = encodeURIComponent(resolvedUrl);
  const encodedText = encodeURIComponent(shareText);

  const externalActions = [
    {
      label: copied ? "Tersalin" : "Salin tautan",
      icon: copied ? (
        <Check className="h-5 w-5 text-green-600" />
      ) : (
        <Link2 className="h-5 w-5" />
      ),
      onClick: handleCopyLink,
    },
    {
      label: "Facebook",
      icon: <span className="text-base font-bold">f</span>,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      label: "Messenger",
      icon: <MessageCircle className="h-5 w-5" />,
      href: `https://www.facebook.com/dialog/send?link=${encodedUrl}&app_id=0&redirect_uri=${encodedUrl}`,
    },
    {
      label: "WhatsApp",
      icon: <Send className="h-4 w-4" />,
      href: `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${resolvedUrl}`)}`,
    },
    {
      label: "Email",
      icon: <Mail className="h-5 w-5" />,
      href: `mailto:?subject=${encodeURIComponent("Bagikan dari Famora")}&body=${encodeURIComponent(`${shareText}\n\n${resolvedUrl}`)}`,
    },
    {
      label: "Threads",
      icon: <span className="text-base font-semibold">@</span>,
      href: `https://www.threads.net/intent/post?text=${encodedText}&url=${encodedUrl}`,
    },
    {
      label: "X",
      icon: <span className="text-base font-bold">X</span>,
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-[540px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative flex items-center justify-center border-b border-neutral-100 px-4 py-3.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="absolute left-4 flex h-8 w-8 items-center justify-center rounded-full text-black hover:bg-neutral-100"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
          <h2 className="text-[15px] font-bold text-black">Bagikan</h2>
        </div>

        {/* Kolom Pencarian */}
        <div className="px-4 pb-2 pt-3">
          <div className="flex items-center gap-2 rounded-xl bg-neutral-100 px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-neutral-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari..."
              className="w-full bg-transparent text-sm text-black placeholder:text-neutral-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Hapus pencarian"
                className="text-neutral-400 hover:text-black"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Grid Daftar Pengguna */}
        <div className="max-h-[300px] min-h-[210px] overflow-y-auto px-3 py-3">
          {loading ? (
            <div className="flex h-[180px] items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-neutral-400" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex h-[180px] items-center justify-center text-sm text-neutral-400">
              Akun tidak ditemukan
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4">
              {filteredUsers.map((user) => {
                const isSelected = selectedIds.includes(user.id);
                const displayName = user.full_name || user.username;

                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => toggleSelect(user.id)}
                    className={`group flex flex-col items-center rounded-xl px-1.5 py-2 transition-colors ${
                      isSelected ? "bg-neutral-100" : "hover:bg-neutral-50"
                    }`}
                  >
                    <div className="relative h-16 w-16 overflow-hidden rounded-full border border-neutral-200 bg-neutral-100">
                      {user.avatar_url ? (
                        <img
                          src={user.avatar_url}
                          alt={displayName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-neutral-500">
                          <User className="h-7 w-7" />
                        </div>
                      )}

                      {isSelected && (
                        <div className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-black text-white">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </div>
                      )}
                    </div>

                    <span className="mt-2 line-clamp-2 w-full text-center text-xs leading-tight text-black">
                      {displayName}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer: Kirim ke Akun Terpilih atau Bar Aksi Eksternal */}
        {selectedIds.length > 0 ? (
          <div className="flex flex-col gap-2.5 border-t border-neutral-100 px-4 py-3">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tulis pesan..."
              className="w-full rounded-xl bg-neutral-100 px-3 py-2 text-sm text-black placeholder:text-neutral-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSendInternal}
              className="w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              Kirim ({selectedIds.length})
            </button>
          </div>
        ) : (
          <div className="relative border-t border-neutral-100 px-4 py-3.5">
            {sentNotice && (
              <div className="mb-2 rounded-lg bg-neutral-900 px-3 py-1.5 text-center text-xs font-medium text-white">
                {sentNotice}
              </div>
            )}

            <div
              ref={actionsScrollRef}
              className="no-scrollbar flex items-start gap-4 overflow-x-auto pr-8"
            >
              {externalActions.map((action) => {
                const content = (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 text-black transition-colors group-hover:bg-neutral-200">
                      {action.icon}
                    </div>
                    <span className="w-14 truncate text-center text-[11px] font-medium text-neutral-700">
                      {action.label}
                    </span>
                  </>
                );

                if (action.href) {
                  return (
                    <a
                      key={action.label}
                      href={action.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex shrink-0 flex-col items-center gap-1.5"
                    >
                      {content}
                    </a>
                  );
                }

                return (
                  <button
                    key={action.label}
                    type="button"
                    onClick={action.onClick}
                    className="group flex shrink-0 flex-col items-center gap-1.5"
                  >
                    {content}
                  </button>
                );
              })}

              {typeof navigator !== "undefined" && "share" in navigator && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="group flex shrink-0 flex-col items-center gap-1.5"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 text-black transition-colors group-hover:bg-neutral-200">
                    <Share2 className="h-5 w-5" />
                  </div>
                  <span className="w-14 truncate text-center text-[11px] font-medium text-neutral-700">
                    Lainnya
                  </span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleScrollActions}
              aria-label="Geser opsi berbagi"
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-md hover:bg-neutral-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}