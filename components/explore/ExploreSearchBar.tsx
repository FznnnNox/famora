"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, Search, User, X } from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import type { ProfileResult } from "./utils";

interface ExploreSearchBarProps {
  query: string;
  myId: string | null;
  following: Record<string, boolean>;
  onQueryChange: (value: string) => void;
  onToggleFollow: (targetUserId: string) => void;
}

export default function ExploreSearchBar({
  query,
  myId,
  following,
  onQueryChange,
  onToggleFollow,
}: ExploreSearchBarProps) {
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [userResults, setUserResults] = useState<ProfileResult[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  // Tutup dropdown pencarian saat klik di luar
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setIsSearchFocused(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Cari akun (username / full_name) langsung ke Supabase dengan debounce
  useEffect(() => {
    const trimmed = query.trim().replace(/^@/, "");
    if (!trimmed) {
      setUserResults([]);
      setSearchingUsers(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearchingUsers(true);
      const supabase = createClient();
      const pattern = `%${trimmed}%`;

      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, full_name, avatar_url")
        .or(`username.ilike.${pattern},full_name.ilike.${pattern}`)
        .limit(10);

      if (error) {
        console.error("Gagal mencari akun:", error.message);
        setUserResults([]);
      } else {
        setUserResults((data || []) as ProfileResult[]);
      }
      setSearchingUsers(false);
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const showUserDropdown = isSearchFocused && query.trim().length > 0;

  return (
    <div ref={searchBoxRef} className="relative mx-auto mb-6 max-w-[520px]">
      <div className="flex items-center gap-2.5 rounded-full bg-neutral-100 px-4 py-2.5 text-sm text-neutral-600 focus-within:ring-1 focus-within:ring-neutral-300">
        <Search
          className="h-4 w-4 shrink-0 text-neutral-400"
          strokeWidth={2}
        />
        <input
          type="text"
          value={query}
          onFocus={() => setIsSearchFocused(true)}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setIsSearchFocused(true);
          }}
          placeholder="Cari username atau postingan"
          className="w-full bg-transparent text-sm text-black placeholder:text-neutral-500 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              onQueryChange("");
              setUserResults([]);
            }}
            aria-label="Hapus pencarian"
            className="text-neutral-400 hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Dropdown Hasil Pencarian Akun seperti Instagram */}
      {showUserDropdown && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
          {searchingUsers ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-neutral-400" />
            </div>
          ) : userResults.length === 0 ? (
            <div className="px-4 py-5 text-center text-xs text-neutral-500">
              Akun &ldquo;{query.trim()}&rdquo; tidak ditemukan.
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto py-1.5">
              <p className="px-4 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
                Akun
              </p>
              {userResults.map((acc) => {
                const isMe = myId === acc.id;
                const isFollowing = !!following[acc.id];

                return (
                  <div
                    key={acc.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 transition hover:bg-neutral-50"
                  >
                    <Link
                      href={`/profile/${acc.username}`}
                      onClick={() => setIsSearchFocused(false)}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      {acc.avatar_url ? (
                        <img
                          src={acc.avatar_url}
                          alt={acc.username}
                          className="h-10 w-10 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-neutral-500">
                          <User className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-black">
                          {acc.username}
                        </p>
                        {acc.full_name && (
                          <p className="truncate text-xs text-neutral-500">
                            {acc.full_name}
                          </p>
                        )}
                      </div>
                    </Link>

                    {myId && !isMe && (
                      <button
                        type="button"
                        onClick={() => onToggleFollow(acc.id)}
                        className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                          isFollowing
                            ? "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                            : "bg-black text-white hover:bg-neutral-800"
                        }`}
                      >
                        {isFollowing ? "Mengikuti" : "Follow"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}