"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Search, User } from "lucide-react";

import { createClient } from "@/lib/supabase/client";

interface ProfileItem {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at?: string;
}

const MAX_VISIBLE_COUNT = 5;

export default function RightSidebar() {
  const [members, setMembers] = useState<ProfileItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [myId, setMyId] = useState<string | null>(null);
  const [following, setFollowing] = useState<Record<string, boolean>>({});
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadSuggestions = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMyId(null);
      setMembers([]);
      setFollowing({});
      setLoading(false);
      return;
    }

    setMyId(user.id);

    const { data: myProfile } = await supabase
      .from("profiles")
      .select("family_id")
      .eq("id", user.id)
      .single();

    if (!myProfile?.family_id) {
      setMembers([]);
      setLoading(false);
      return;
    }

    const [membersRes, followsRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, username, full_name, avatar_url, bio, created_at")
        .eq("family_id", myProfile.family_id)
        .neq("id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", user.id),
    ]);

    if (membersRes.error) {
      console.error("Gagal memuat saran ikuti:", membersRes.error.message);
      setMembers([]);
    } else {
      setMembers((membersRes.data || []) as ProfileItem[]);
    }

    if (followsRes.error) {
      console.error("Gagal memuat status follow:", followsRes.error.message);
    } else {
      const followMap: Record<string, boolean> = {};
      for (const row of followsRes.data || []) {
        followMap[row.following_id] = true;
      }
      setFollowing(followMap);
    }

    setLoading(false);
  }, []);

  const syncFollowing = useCallback(async () => {
    if (!myId) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", myId);

    if (error) {
      console.error("Gagal sinkron follow:", error.message);
      return;
    }

    const followMap: Record<string, boolean> = {};
    for (const row of data || []) {
      followMap[row.following_id] = true;
    }
    setFollowing(followMap);
  }, [myId]);

  useEffect(() => {
    loadSuggestions();

    const handleMemberRefresh = () => {
      loadSuggestions();
    };
    window.addEventListener("famora:member-created", handleMemberRefresh);
    return () => {
      window.removeEventListener("famora:member-created", handleMemberRefresh);
    };
  }, [loadSuggestions]);

  useEffect(() => {
    const handleFollowSync = () => {
      syncFollowing();
    };
    window.addEventListener("famora:follow-updated", handleFollowSync);
    return () => {
      window.removeEventListener("famora:follow-updated", handleFollowSync);
    };
  }, [syncFollowing]);

  const visibleMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = !q
      ? members
      : members.filter((member) => {
          const username = (member.username || "").toLowerCase();
          const fullName = (member.full_name || "").toLowerCase();
          return username.includes(q) || fullName.includes(q);
        });

    return filtered.slice(0, MAX_VISIBLE_COUNT);
  }, [members, searchQuery]);

  const handleToggleFollow = async (targetId: string) => {
    if (!myId || targetId === myId || togglingId === targetId) return;

    const supabase = createClient();
    const isCurrentlyFollowing = !!following[targetId];

    setTogglingId(targetId);
    setFollowing((prev) => ({
      ...prev,
      [targetId]: !isCurrentlyFollowing,
    }));

    try {
      if (isCurrentlyFollowing) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", myId)
          .eq("following_id", targetId);

        if (error) {
          console.error("Gagal unfollow:", error.message);
          setFollowing((prev) => ({ ...prev, [targetId]: true }));
          return;
        }
      } else {
        const { error } = await supabase.from("follows").insert({
          follower_id: myId,
          following_id: targetId,
        });

        if (error) {
          console.error("Gagal follow:", error.message);
          setFollowing((prev) => ({ ...prev, [targetId]: false }));
          return;
        }
      }

      window.dispatchEvent(new Event("famora:follow-updated"));
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <aside className="sticky top-0 hidden h-screen w-[320px] shrink-0 flex-col gap-6 overflow-hidden bg-white px-6 py-6 lg:flex xl:w-[360px]">
      {/* Search Bar */}
      <div className="relative flex shrink-0 items-center">
        <Search className="pointer-events-none absolute left-4 h-4 w-4 text-neutral-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari anggota keluarga..."
          className="w-full rounded-full bg-[#f3f3f3] py-2.5 pl-11 pr-4 text-sm text-black placeholder:text-neutral-500 focus:outline-none focus:ring-1 focus:ring-neutral-300"
        />
      </div>

      {/* Saran Ikuti */}
      <div className="flex flex-col">
        <h2 className="mb-4 text-sm font-bold text-black">Saran ikuti</h2>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-neutral-400" />
          </div>
        ) : visibleMembers.length === 0 ? (
          <p className="text-xs text-neutral-400">
            {searchQuery.trim()
              ? "Anggota keluarga tidak ditemukan."
              : "Belum ada anggota keluarga lain."}
          </p>
        ) : (
          <div className="flex flex-col gap-3.5">
            {visibleMembers.map((member) => {
              const isFollowing = !!following[member.id];
              const isBusy = togglingId === member.id;

              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3"
                >
                  <Link
                    href={`/profile/${member.username}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-neutral-200 bg-[#e5e5e5] text-[#737373]">
                      {member.avatar_url ? (
                        <img
                          src={member.avatar_url}
                          alt={member.username}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-5 w-5" />
                      )}
                    </div>

                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold leading-tight text-black hover:underline">
                        {member.username}
                      </span>
                      <span className="truncate text-xs leading-tight text-neutral-500">
                        {member.full_name || member.bio || "Anggota keluarga"}
                      </span>
                    </div>
                  </Link>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleFollow(member.id)}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                      isFollowing
                        ? "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                        : "bg-black text-white hover:bg-neutral-800"
                    }`}
                  >
                    {isFollowing ? "Mengikuti" : "Ikuti"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}