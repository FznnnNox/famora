"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import NotificationRow from "./NotificationRow";
import type {
  FilterKey,
  NotificationItem,
  NotificationsDrawerProps,
  RawFollowerRow,
  RawPostRow,
} from "./types";
import {
  formatTimeAgo,
  getGroup,
  isVideoUrl,
  NOTIFICATION_FILTERS,
  NOTIFICATION_GROUPS,
} from "./utils";

export default function NotificationsDrawer({
  isOpen,
  onClose,
}: NotificationsDrawerProps) {
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [myId, setMyId] = useState<string | null>(null);
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({});
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setMyId(null);
        setNotifications([]);
        setFollowingMap({});
        return;
      }

      setMyId(user.id);
      const items: NotificationItem[] = [];

      // Ambil postingan, daftar pengikut saya, dan daftar yang saya ikuti secara paralel
      const [postsRes, followersRes, myFollowingRes] = await Promise.all([
        supabase
          .from("posts")
          .select(
            `
            id,
            media_urls,
            likes (
              user_id,
              created_at,
              profiles:user_id ( username, avatar_url )
            ),
            comments (
              id,
              user_id,
              content,
              created_at,
              profiles:user_id ( username, avatar_url )
            )
          `
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("follows")
          .select(
            `
            follower_id,
            created_at,
            profiles:follower_id ( username, avatar_url )
          `
          )
          .eq("following_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", user.id),
      ]);

      // Status akun yang sudah saya ikuti (untuk tombol Ikuti balik / Mengikuti)
      const fMap: Record<string, boolean> = {};
      if (!myFollowingRes.error && myFollowingRes.data) {
        for (const row of myFollowingRes.data) {
          fMap[row.following_id] = true;
        }
      }
      setFollowingMap(fMap);

      // Notifikasi Suka & Komentar
      if (postsRes.error) {
        console.error(
          "Gagal memuat notifikasi postingan:",
          postsRes.error.message
        );
      } else if (postsRes.data) {
        const rows = postsRes.data as unknown as RawPostRow[];

        for (const post of rows) {
          const thumb = post.media_urls?.[0] || null;
          const isVideo = thumb ? isVideoUrl(thumb) : false;

          for (const like of post.likes || []) {
            if (like.user_id === user.id) continue;
            const createdAt = like.created_at || new Date().toISOString();
            items.push({
              id: `like-${post.id}-${like.user_id}`,
              category: "likes",
              group: getGroup(createdAt),
              userId: like.user_id,
              username: like.profiles?.username || "user",
              avatarUrl: like.profiles?.avatar_url || null,
              message: "menyukai postingan kamu.",
              time: formatTimeAgo(createdAt),
              createdAt,
              postThumb: thumb,
              isVideoThumb: isVideo,
            });
          }

          for (const comment of post.comments || []) {
            if (comment.user_id === user.id) continue;
            const createdAt = comment.created_at;
            items.push({
              id: `comment-${comment.id}`,
              category: "comments",
              group: getGroup(createdAt),
              userId: comment.user_id,
              username: comment.profiles?.username || "user",
              avatarUrl: comment.profiles?.avatar_url || null,
              message: `berkomentar: "${comment.content}"`,
              time: formatTimeAgo(createdAt),
              createdAt,
              postThumb: thumb,
              isVideoThumb: isVideo,
            });
          }
        }
      }

      // Notifikasi Follow (orang yang mengikuti saya)
      if (followersRes.error) {
        console.error(
          "Gagal memuat notifikasi follow:",
          followersRes.error.message
        );
      } else if (followersRes.data) {
        const followRows = followersRes.data as unknown as RawFollowerRow[];
        for (const f of followRows) {
          if (f.follower_id === user.id) continue;
          const createdAt = f.created_at || new Date().toISOString();
          items.push({
            id: `follow-${f.follower_id}`,
            category: "follows",
            group: getGroup(createdAt),
            userId: f.follower_id,
            username: f.profiles?.username || "user",
            avatarUrl: f.profiles?.avatar_url || null,
            message: "mulai mengikuti kamu.",
            time: formatTimeAgo(createdAt),
            createdAt,
            hasFollowBtn: true,
          });
        }
      }

      // Notifikasi Sistem
      if (user.created_at) {
        items.push({
          id: `system-welcome-${user.id}`,
          category: "system",
          group: getGroup(user.created_at),
          isSystem: true,
          message:
            "Kamu membuat profil baru di akun Famora kamu. Tinjau cara masuk.",
          time: formatTimeAgo(user.created_at),
          createdAt: user.created_at,
        });
      }

      items.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setNotifications(items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    localStorage.setItem("famora:notif-last-seen", new Date().toISOString());
    window.dispatchEvent(new Event("famora:notifications-read"));

    loadNotifications();
  }, [isOpen, loadNotifications]);

  const handleToggleFollowBack = async (targetUserId: string) => {
    if (!myId || targetUserId === myId || togglingId === targetUserId) return;

    const supabase = createClient();
    const isCurrentlyFollowing = !!followingMap[targetUserId];

    setTogglingId(targetUserId);
    setFollowingMap((prev) => ({
      ...prev,
      [targetUserId]: !isCurrentlyFollowing,
    }));

    try {
      if (isCurrentlyFollowing) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", myId)
          .eq("following_id", targetUserId);

        if (error) {
          console.error("Gagal unfollow:", error.message);
          setFollowingMap((prev) => ({ ...prev, [targetUserId]: true }));
          return;
        }
      } else {
        const { error } = await supabase.from("follows").insert({
          follower_id: myId,
          following_id: targetUserId,
        });

        if (error) {
          console.error("Gagal follow balik:", error.message);
          setFollowingMap((prev) => ({ ...prev, [targetUserId]: false }));
          return;
        }
      }

      // Sinkronkan Feed (munculkan/sembunyikan story) & RightSidebar
      window.dispatchEvent(new Event("famora:follow-updated"));
    } finally {
      setTogglingId(null);
    }
  };

  if (!isOpen) return null;

  const filtered =
    activeFilter === "all"
      ? notifications
      : notifications.filter((n) => n.category === activeFilter);

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/10 sm:bg-transparent"
      />

      <aside
        role="dialog"
        aria-label="Notifikasi"
        className="fixed inset-0 z-50 flex flex-col bg-white shadow-[8px_0_24px_rgba(0,0,0,0.08)] sm:left-[72px] sm:right-auto sm:w-[400px] sm:rounded-r-2xl sm:border-r sm:border-neutral-200"
      >
        <div className="flex items-center justify-between px-5 pb-4 pt-5">
          <h2 className="text-2xl font-bold tracking-tight text-black">
            Notifikasi
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup notifikasi"
            className="rounded-full p-1.5 text-black transition hover:bg-neutral-100"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-5 pb-5">
          {NOTIFICATION_FILTERS.map((filter) => {
            const isActive = activeFilter === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                onClick={() => setActiveFilter(filter.key)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? "border-black bg-neutral-100 text-black"
                    : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-6">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-neutral-400" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-neutral-500">
              Belum ada notifikasi di kategori ini.
            </div>
          ) : (
            NOTIFICATION_GROUPS.map((groupName) => {
              const items = filtered.filter((n) => n.group === groupName);
              if (items.length === 0) return null;

              return (
                <div key={groupName} className="mb-6">
                  <h3 className="mb-3 text-sm font-bold text-black">
                    {groupName}
                  </h3>

                  <div className="flex flex-col gap-4">
                    {items.map((item) => {
                      const isFollowingBack = item.userId
                        ? !!followingMap[item.userId]
                        : false;
                      const isBusy = item.userId
                        ? togglingId === item.userId
                        : false;

                      return (
                        <NotificationRow
                          key={item.id}
                          item={item}
                          isFollowingBack={isFollowingBack}
                          isBusy={isBusy}
                          onClose={onClose}
                          onToggleFollowBack={handleToggleFollowBack}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}