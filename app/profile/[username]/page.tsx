"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  Copy,
  Grid3X3,
  Loader2,
  MoreHorizontal,
  Play,
  Plus,
  User,
  UserCheck,
  UserPlus,
} from "lucide-react";

import Sidebar from "@/components/Sidebar";
import CreateStoryModal from "@/components/CreateStoryModal";
import PostDetailModal from "@/components/post-detail/PostDetailModal";
import type { FeedPost } from "@/components/post-detail/types";
import StoryViewer, { StoryItem } from "@/components/StoryViewer";
import { createClient } from "@/lib/supabase/client";

interface ProfileData {
  id: string;
  username: string;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
}

interface DbStory {
  id: string;
  user_id: string;
  media_url: string;
  caption: string | null;
  highlight_title: string | null;
  created_at: string;
  expires_at: string;
  profiles: {
    username: string;
    avatar_url: string | null;
  } | null;
}

interface HighlightGroup {
  key: string;
  title: string;
  coverUrl: string;
  items: StoryItem[];
}

function formatTimeAgo(dateStr: string) {
  const diffSec = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diffSec < 60) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}j`;
  return `${Math.floor(diffHour / 24)}h`;
}

function isVideoUrl(url: string) {
  return /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(url);
}

function ProfileContent() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const usernameParam = decodeURIComponent(params.username || "");

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [savedPosts, setSavedPosts] = useState<FeedPost[]>([]);

  // Follow state
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  // Menu titik tiga & toast
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [menuToast, setMenuToast] = useState<string | null>(null);

  // Story aktif 24 jam (untuk ring merah di avatar profil)
  const [activeStories, setActiveStories] = useState<StoryItem[]>([]);
  // Grup sorotan (untuk baris lingkaran di bawah tombol aksi)
  const [highlights, setHighlights] = useState<HighlightGroup[]>([]);

  const [viewerStories, setViewerStories] = useState<StoryItem[]>([]);
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [activeHighlightIndex, setActiveHighlightIndex] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"posts" | "saved" | "tagged">("posts");
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [isCreateStoryOpen, setIsCreateStoryOpen] = useState(false);

  const showMenuToast = (msg: string) => {
    setMenuToast(msg);
    setTimeout(() => setMenuToast(null), 2500);
  };

  useEffect(() => {
    if (!profileMenuOpen) return;
    const closeMenu = () => setProfileMenuOpen(false);
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, [profileMenuOpen]);

  const handleShareProfile = async () => {
    setProfileMenuOpen(false);
    const url = `${window.location.origin}/profile/${profile?.username}`;
    try {
      await navigator.clipboard.writeText(url);
      showMenuToast("Link profil disalin!");
    } catch {
      showMenuToast("Gagal menyalin link profil.");
    }
  };

  const loadFollowStats = useCallback(
    async (targetUserId: string, currentUserId: string | null) => {
      const supabase = createClient();

      const [followersRes, followingRes, checkFollowRes] = await Promise.all([
        supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("following_id", targetUserId),
        supabase
          .from("follows")
          .select("*", { count: "exact", head: true })
          .eq("follower_id", targetUserId),
        currentUserId && currentUserId !== targetUserId
          ? supabase
              .from("follows")
              .select("follower_id")
              .eq("follower_id", currentUserId)
              .eq("following_id", targetUserId)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);

      if (!followersRes.error) {
        setFollowersCount(followersRes.count || 0);
      } else {
        console.error("Gagal memuat jumlah pengikut:", followersRes.error.message);
      }

      if (!followingRes.error) {
        setFollowingCount(followingRes.count || 0);
      } else {
        console.error("Gagal memuat jumlah mengikuti:", followingRes.error.message);
      }

      if (currentUserId && currentUserId !== targetUserId) {
        setIsFollowing(Boolean(checkFollowRes.data));
      } else {
        setIsFollowing(false);
      }
    },
    []
  );

  const loadProfileStories = useCallback(async (targetUserId: string) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("stories")
      .select(`
        id,
        user_id,
        media_url,
        caption,
        highlight_title,
        created_at,
        expires_at,
        profiles:user_id ( username, avatar_url )
      `)
      .eq("user_id", targetUserId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Gagal memuat story profil:", error.message);
      return;
    }

    const rows = (data || []) as unknown as DbStory[];
    const nowMs = Date.now();

    const liveRows = rows.filter(
      (s) => new Date(s.expires_at).getTime() > nowMs
    );
    const liveChronological = [...liveRows].reverse();
    setActiveStories(
      liveChronological.map((s, idx) => ({
        id: 1000 + idx,
        dbId: s.id,
        userId: s.user_id,
        username: s.profiles?.username || "user",
        avatar: s.profiles?.avatar_url || s.media_url,
        media: s.media_url,
        time: formatTimeAgo(s.created_at),
      }))
    );

    const map = new Map<string, DbStory[]>();
    for (const s of rows) {
      const label = (s.highlight_title || "").trim() || "Story";
      const key = label.toLowerCase();
      if (
        !s.highlight_title?.trim() &&
        new Date(s.expires_at).getTime() <= nowMs
      ) {
        continue;
      }
      const existing = map.get(key) || [];
      existing.push(s);
      map.set(key, existing);
    }

    const groups: HighlightGroup[] = [];
    let runningId = 2000;
    map.forEach((groupRows, key) => {
      const latest = groupRows[0];
      const title = (latest.highlight_title || "").trim() || "Story";
      const chronological = [...groupRows].reverse();

      groups.push({
        key,
        title,
        coverUrl: latest.media_url,
        items: chronological.map((s) => ({
          id: runningId++,
          dbId: s.id,
          userId: s.user_id,
          username: s.profiles?.username || "user",
          title,
          avatar: latest.media_url,
          media: s.media_url,
          time: formatTimeAgo(s.created_at),
        })),
      });
    });

    setHighlights(groups);
  }, []);

  const loadProfileData = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setMyId(user?.id || null);

    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("id, username, full_name, bio, avatar_url")
      .eq("username", usernameParam)
      .single();

    if (profileError || !profileData) {
      console.error("Profil tidak ditemukan:", profileError?.message);
      setLoading(false);
      return;
    }

    setProfile(profileData);

    const { data: postData } = await supabase
      .from("posts")
      .select(`
        id,
        user_id,
        caption,
        media_urls,
        created_at,
        profiles:user_id ( username, full_name, avatar_url ),
        likes ( user_id ),
        bookmarks ( user_id ),
        comments (
          id,
          content,
          created_at,
          user_id,
          profiles:user_id ( username, full_name, avatar_url )
        )
      `)
      .eq("user_id", profileData.id)
      .order("created_at", { ascending: false });

    if (postData) {
      setPosts(postData as unknown as FeedPost[]);
    }

    if (user?.id && user.id === profileData.id) {
      const { data: bookmarkRows } = await supabase
        .from("bookmarks")
        .select("post_id")
        .eq("user_id", user.id);

      const savedIds = (bookmarkRows || []).map((b) => b.post_id);
      if (savedIds.length > 0) {
        const { data: savedData } = await supabase
          .from("posts")
          .select(`
            id,
            user_id,
            caption,
            media_urls,
            created_at,
            profiles:user_id ( username, full_name, avatar_url ),
            likes ( user_id ),
            bookmarks ( user_id ),
            comments (
              id,
              content,
              created_at,
              user_id,
              profiles:user_id ( username, full_name, avatar_url )
            )
          `)
          .in("id", savedIds)
          .order("created_at", { ascending: false });

        if (savedData) {
          setSavedPosts(savedData as unknown as FeedPost[]);
        }
      } else {
        setSavedPosts([]);
      }
    }

    await Promise.all([
      loadProfileStories(profileData.id),
      loadFollowStats(profileData.id, user?.id || null),
    ]);
    setLoading(false);
  }, [usernameParam, loadProfileStories, loadFollowStats]);

  useEffect(() => {
    loadProfileData();

    const handlePostRefresh = () => {
      loadProfileData();
    };

    window.addEventListener("famora:post-created", handlePostRefresh);
    window.addEventListener("famora:post-updated", handlePostRefresh);
    return () => {
      window.removeEventListener("famora:post-created", handlePostRefresh);
      window.removeEventListener("famora:post-updated", handlePostRefresh);
    };
  }, [loadProfileData]);

  useEffect(() => {
    if (!profile?.id) return;
    const handleStoryRefresh = () => loadProfileStories(profile.id);
    window.addEventListener("famora:story-created", handleStoryRefresh);
    return () => {
      window.removeEventListener("famora:story-created", handleStoryRefresh);
    };
  }, [profile?.id, loadProfileStories]);

  const handleToggleFollow = async () => {
    if (!myId || !profile || myId === profile.id || followLoading) return;
    setFollowLoading(true);
    const supabase = createClient();

    const prevFollowing = isFollowing;
    const prevCount = followersCount;

    setIsFollowing(!prevFollowing);
    setFollowersCount(prevFollowing ? Math.max(0, prevCount - 1) : prevCount + 1);

    try {
      if (prevFollowing) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", myId)
          .eq("following_id", profile.id);

        if (error) {
          console.error("Gagal batal mengikuti:", error.message);
          setIsFollowing(prevFollowing);
          setFollowersCount(prevCount);
        }
      } else {
        const { error } = await supabase.from("follows").insert({
          follower_id: myId,
          following_id: profile.id,
        });

        if (error) {
          console.error("Gagal mengikuti:", error.message);
          setIsFollowing(prevFollowing);
          setFollowersCount(prevCount);
        }
      }
    } finally {
      setFollowLoading(false);
    }
  };

  const handleToggleLike = async (post: FeedPost) => {
    if (!myId) return;
    const supabase = createClient();
    const alreadyLiked = post.likes.some((l) => l.user_id === myId);

    const updateList = (list: FeedPost[]) =>
      list.map((p) => {
        if (p.id !== post.id) return p;
        return {
          ...p,
          likes: alreadyLiked
            ? p.likes.filter((l) => l.user_id !== myId)
            : [...p.likes, { user_id: myId }],
        };
      });

    setPosts(updateList);
    setSavedPosts(updateList);

    if (alreadyLiked) {
      await supabase
        .from("likes")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", myId);
    } else {
      await supabase.from("likes").insert({ post_id: post.id, user_id: myId });
    }
  };

  const handleToggleBookmark = async (post: FeedPost) => {
    if (!myId) return;
    const supabase = createClient();
    const alreadySaved = post.bookmarks.some((b) => b.user_id === myId);

    if (alreadySaved) {
      await supabase
        .from("bookmarks")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", myId);
    } else {
      await supabase
        .from("bookmarks")
        .insert({ post_id: post.id, user_id: myId });
    }

    await loadProfileData();
  };

  const submitComment = async (postId: string, content: string) => {
    if (!myId || !content.trim()) return false;
    const supabase = createClient();

    const { error } = await supabase.from("comments").insert({
      post_id: postId,
      user_id: myId,
      content: content.trim(),
    });

    if (!error) {
      await loadProfileData();
      return true;
    }
    return false;
  };

  const handleUpdatePost = async (
    postId: string,
    newCaption: string,
    newMediaUrls: string[]
  ) => {
    if (!myId) return false;
    const supabase = createClient();

    const { data, error } = await supabase
      .from("posts")
      .update({ caption: newCaption, media_urls: newMediaUrls })
      .eq("id", postId)
      .eq("user_id", myId)
      .select("id, caption, media_urls");

    if (error) {
      console.error("Gagal mengubah postingan:", error.message);
      return false;
    }

    if (!data || data.length === 0) {
      console.error("Update ditolak oleh RLS atau postingan tidak ditemukan.");
      return false;
    }

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, caption: newCaption, media_urls: newMediaUrls }
          : p
      )
    );

    window.dispatchEvent(new Event("famora:post-updated"));
    return true;
  };

  const handleDeletePost = async (postId: string) => {
    if (!myId) return false;
    const supabase = createClient();

    const { error } = await supabase
      .from("posts")
      .delete()
      .eq("id", postId)
      .eq("user_id", myId);

    if (error) {
      console.error("Gagal menghapus postingan:", error.message);
      return false;
    }

    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setSavedPosts((prev) => prev.filter((p) => p.id !== postId));
    setActivePostId(null);
    window.dispatchEvent(new Event("famora:post-updated"));
    return true;
  };

  if (loading) {
    return (
      <div className="flex min-h-screen w-full bg-white">
        <Sidebar />
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-neutral-500" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen w-full bg-white">
        <Sidebar />
        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
          <p className="text-lg font-bold text-black">Profil tidak ditemukan</p>
          <p className="mt-1 text-sm text-neutral-500">
            Pengguna @{usernameParam} belum terdaftar.
          </p>
        </div>
      </div>
    );
  }

  const isOwnProfile = myId === profile.id;
  const displayedPosts =
    activeTab === "saved" ? savedPosts : activeTab === "posts" ? posts : [];
  const activePostIndex = activePostId
    ? displayedPosts.findIndex((p) => p.id === activePostId)
    : -1;
  const activePost = activePostIndex >= 0 ? displayedPosts[activePostIndex] : null;
  const hasPrevPost = activePostIndex > 0;
  const hasNextPost =
    activePostIndex >= 0 && activePostIndex < displayedPosts.length - 1;

  return (
    <div className="flex min-h-screen w-full bg-white text-black">
      <Sidebar />

      <main className="mx-auto w-full max-w-[980px] flex-1 pb-24 sm:px-6 sm:pt-9">
        {/* Top Bar Khusus Mobile */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-100 bg-white/95 px-3 py-3 backdrop-blur-xs sm:hidden">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Kembali"
            className="rounded-full p-1 text-black active:bg-neutral-100"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2} />
          </button>
          <span className="truncate text-base font-bold text-black">
            {profile.username}
          </span>
          <div className="w-8" aria-hidden="true" />
        </header>

        {/* Wrapper Header + Tombol + Sorotan (Lebih ramping di tengah pada desktop) */}
        <div className="mx-auto w-full sm:max-w-[680px]">
          {/* Header Profil */}
          <section className="px-4 pt-4 sm:px-0 sm:pt-0">
            <div className="flex items-center gap-6 sm:items-start sm:gap-10">
              {/* Avatar Kiri */}
              <button
                type="button"
                disabled={activeStories.length === 0}
                onClick={() => {
                  if (activeStories.length > 0) {
                    setActiveHighlightIndex(null);
                    setViewerStories(activeStories);
                    setActiveStoryIndex(0);
                  }
                }}
                className={`h-20 w-20 shrink-0 rounded-full p-[3px] transition sm:h-[150px] sm:w-[150px] ${
                  activeStories.length > 0
                    ? "cursor-pointer border-[2.5px] border-red-600 hover:scale-[1.02]"
                    : "cursor-default border border-neutral-200"
                }`}
              >
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.username}
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded-full bg-black text-white">
                    <User className="h-9 w-9 fill-white stroke-none sm:h-16 sm:w-16" />
                  </div>
                )}
              </button>

              {/* Info Kanan: Username + Nama + Statistik + Bio Desktop */}
              <div className="min-w-0 flex-1 sm:pt-1">
                <div className="flex items-center justify-between gap-2 sm:justify-start">
                  <h1 className="truncate text-lg font-bold tracking-tight text-black sm:text-[22px]">
                    {profile.username}
                  </h1>

                  {/* Dropdown Titik Tiga (...) */}
                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setProfileMenuOpen((prev) => !prev)}
                      aria-label="Opsi profil"
                      className="rounded-full p-1 text-black hover:bg-neutral-100"
                    >
                      <MoreHorizontal className="h-5 w-5" />
                    </button>

                    {profileMenuOpen && (
                      <div className="absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-neutral-100 bg-white py-2 shadow-[0_8px_30px_rgba(0,0,0,0.12)] sm:left-0 sm:right-auto">
                        {!isOwnProfile && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setProfileMenuOpen(false);
                                showMenuToast(`@${profile.username} diblokir`);
                              }}
                              className="flex w-full items-center px-5 py-3 text-left text-sm font-normal text-red-500 transition hover:bg-neutral-50"
                            >
                              Block
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setProfileMenuOpen(false);
                                showMenuToast(`@${profile.username} dibatasi`);
                              }}
                              className="flex w-full items-center px-5 py-3 text-left text-sm font-normal text-red-500 transition hover:bg-neutral-50"
                            >
                              Restrict
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setProfileMenuOpen(false);
                                showMenuToast("Profil dilaporkan");
                              }}
                              className="flex w-full items-center px-5 py-3 text-left text-sm font-normal text-red-500 transition hover:bg-neutral-50"
                            >
                              Report
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={handleShareProfile}
                          className="flex w-full items-center px-5 py-3 text-left text-sm font-normal text-black transition hover:bg-neutral-50"
                        >
                          Share this profile
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            showMenuToast(`Akun @${profile.username}`);
                          }}
                          className="flex w-full items-center px-5 py-3 text-left text-sm font-normal text-black transition hover:bg-neutral-50"
                        >
                          About this account
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Full Name Desktop (tepat di bawah username) */}
                {profile.full_name && (
                  <p className="mt-0.5 hidden text-sm text-neutral-900 sm:block">
                    {profile.full_name}
                  </p>
                )}

                {/* Statistik */}
                <div className="mt-3 flex items-center gap-6 text-sm sm:mt-3.5 sm:gap-7">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1">
                    <strong className="text-[15px] font-bold leading-tight text-black sm:text-sm">
                      {posts.length.toLocaleString("id-ID")}
                    </strong>
                    <span className="text-xs text-neutral-600 sm:text-sm sm:text-neutral-800">
                      postingan
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1">
                    <strong className="text-[15px] font-bold leading-tight text-black sm:text-sm">
                      {followersCount.toLocaleString("id-ID")}
                    </strong>
                    <span className="text-xs text-neutral-600 sm:text-sm sm:text-neutral-800">
                      pengikut
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1">
                    <strong className="text-[15px] font-bold leading-tight text-black sm:text-sm">
                      {followingCount.toLocaleString("id-ID")}
                    </strong>
                    <span className="text-xs text-neutral-600 sm:text-sm sm:text-neutral-800">
                      mengikuti
                    </span>
                  </div>
                </div>

                {/* Bio Desktop */}
                <div className="mt-3.5 hidden sm:block">
                  {profile.bio && (
                    <p className="whitespace-pre-line text-sm leading-snug text-black">
                      {profile.bio}
                    </p>
                  )}
                  <p className="mt-1.5 text-sm font-semibold text-neutral-900">
                    @{profile.username}
                  </p>
                </div>
              </div>
            </div>

            {/* Bio Mobile (di bawah avatar) */}
            <div className="mt-3 sm:hidden">
              {profile.full_name && (
                <p className="text-sm font-bold text-black">{profile.full_name}</p>
              )}
              {profile.bio && (
                <p className="mt-0.5 whitespace-pre-line text-sm leading-snug text-black">
                  {profile.bio}
                </p>
              )}
              <p className="mt-1 text-xs font-semibold text-neutral-700">
                @{profile.username}
              </p>
            </div>
          </section>

          {/* Tombol Aksi Lebar Penuh Ala Instagram Desktop */}
          <section className="mt-4 px-4 sm:mt-7 sm:px-0">
            {isOwnProfile ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <Link
                  href="/profile/edit"
                  className="flex flex-1 items-center justify-center rounded-xl bg-neutral-100 py-2 text-sm font-semibold text-black transition hover:bg-neutral-200 sm:py-2.5"
                >
                  Edit profil
                </Link>
                <button
                  type="button"
                  className="flex-1 rounded-xl bg-neutral-100 py-2 text-sm font-semibold text-black transition hover:bg-neutral-200 sm:py-2.5"
                >
                  Lihat arsip
                </button>
              </div>
            ) : myId ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={followLoading}
                  onClick={handleToggleFollow}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-2 text-sm font-semibold transition disabled:opacity-60 sm:py-2.5 ${
                    isFollowing
                      ? "bg-neutral-100 text-black hover:bg-neutral-200"
                      : "bg-[#4A5DF9] text-white hover:bg-[#3B4EE0]"
                  }`}
                >
                  {followLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isFollowing ? (
                    <>
                      <span>Mengikuti</span>
                      <ChevronDown className="h-4 w-4" strokeWidth={2.2} />
                    </>
                  ) : (
                    "Ikuti"
                  )}
                </button>

                <Link
                  href={`/messages?user=${profile.id}`}
                  className="flex flex-1 items-center justify-center rounded-xl bg-neutral-100 py-2 text-sm font-semibold text-black transition hover:bg-neutral-200 sm:py-2.5"
                >
                  Pesan
                </Link>

                <button
                  type="button"
                  onClick={handleShareProfile}
                  aria-label="Bagikan profil"
                  className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-black transition hover:bg-neutral-200 sm:flex"
                >
                  <UserPlus className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            ) : null}
          </section>

          {/* Daftar Sorotan (Highlights) / Tombol Baru */}
          {(isOwnProfile || highlights.length > 0) && (
            <section className="mt-5 px-4 sm:mt-8 sm:px-0">
              <div className="no-scrollbar flex items-center gap-4 overflow-x-auto py-1 sm:gap-6">
                {isOwnProfile && (
                  <button
                    type="button"
                    onClick={() => setIsCreateStoryOpen(true)}
                    className="flex shrink-0 flex-col items-center gap-1.5"
                  >
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-neutral-300 bg-neutral-50 text-neutral-400 transition hover:border-red-600 hover:text-red-600 sm:h-[78px] sm:w-[78px]">
                      <Plus className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.5} />
                    </div>
                    <span className="text-xs font-medium text-black">Baru</span>
                  </button>
                )}

                {highlights.map((group, idx) => (
                  <button
                    key={group.key}
                    type="button"
                    onClick={() => {
                      setActiveHighlightIndex(idx);
                      setViewerStories(group.items);
                      setActiveStoryIndex(0);
                    }}
                    className="flex shrink-0 flex-col items-center gap-1.5"
                  >
                    <div className="h-16 w-16 rounded-full border border-neutral-300 p-0.5 transition-transform hover:scale-105 sm:h-[78px] sm:w-[78px]">
                      <img
                        src={group.coverUrl}
                        alt={group.title}
                        className="h-full w-full rounded-full object-cover"
                      />
                    </div>
                    <span className="w-16 truncate text-center text-xs font-medium text-black sm:w-[78px]">
                      {group.title}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Tab Navigasi (Underline di bawah ikon ala Instagram Web baru) */}
        <div className="mt-5 grid grid-cols-3 border-b border-neutral-200 sm:mt-10 sm:flex sm:items-center sm:justify-center sm:gap-28">
          <button
            type="button"
            onClick={() => setActiveTab("posts")}
            className={`-mb-px flex items-center justify-center border-b-2 py-3 transition sm:px-6 ${
              activeTab === "posts"
                ? "border-black text-black"
                : "border-transparent text-neutral-400 hover:text-black"
            }`}
            aria-label="Postingan"
          >
            <Grid3X3 className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("saved")}
            className={`-mb-px flex items-center justify-center border-b-2 py-3 transition sm:px-6 ${
              activeTab === "saved"
                ? "border-black text-black"
                : "border-transparent text-neutral-400 hover:text-black"
            }`}
            aria-label="Tersimpan"
          >
            <Bookmark className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tagged")}
            className={`-mb-px flex items-center justify-center border-b-2 py-3 transition sm:px-6 ${
              activeTab === "tagged"
                ? "border-black text-black"
                : "border-transparent text-neutral-400 hover:text-black"
            }`}
            aria-label="Ditandai"
          >
            <UserCheck className="h-5 w-5" />
          </button>
        </div>

        {/* Grid Postingan: 3 kolom di mobile, 4 kolom di desktop */}
        {displayedPosts.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-sm font-semibold text-neutral-500">
              {activeTab === "saved"
                ? "Belum ada postingan tersimpan."
                : activeTab === "tagged"
                ? "Belum ada postingan yang ditandai."
                : "Belum ada postingan."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-0.5 sm:gap-1 md:grid-cols-4">
            {displayedPosts.map((post) => {
              const cover = post.media_urls?.[0];
              if (!cover) return null;
              const isVideo = isVideoUrl(cover);
              const isMulti = (post.media_urls?.length || 0) > 1;

              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => setActivePostId(post.id)}
                  className="group relative aspect-[4/5] w-full overflow-hidden bg-neutral-100"
                >
                  {isVideo ? (
                    <>
                      <video
                        src={cover}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                      />
                      <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center text-white drop-shadow">
                        <Play className="h-4 w-4 fill-white" />
                      </span>
                    </>
                  ) : (
                    <>
                      <img
                        src={cover}
                        alt={post.caption || "Postingan"}
                        className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                      />
                      {isMulti && (
                        <span className="absolute right-2 top-2 text-white drop-shadow">
                          <Copy className="h-4 w-4" strokeWidth={2.2} />
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal Detail Postingan */}
      <PostDetailModal
        post={activePost}
        myId={myId}
        isFollowing={isFollowing}
        hasPrev={hasPrevPost}
        hasNext={hasNextPost}
        onPrevPost={() => {
          if (hasPrevPost)
            setActivePostId(displayedPosts[activePostIndex - 1].id);
        }}
        onNextPost={() => {
          if (hasNextPost)
            setActivePostId(displayedPosts[activePostIndex + 1].id);
        }}
        onClose={() => setActivePostId(null)}
        onToggleLike={handleToggleLike}
        onToggleBookmark={handleToggleBookmark}
        onToggleFollow={handleToggleFollow}
        onReportPost={() => {}}
        onAddComment={submitComment}
        onUpdatePost={handleUpdatePost}
        onDeletePost={handleDeletePost}
      />

      {/* Modal Buat Story Baru */}
      <CreateStoryModal
        isOpen={isCreateStoryOpen}
        onClose={() => setIsCreateStoryOpen(false)}
      />

      {/* Overlay Story Viewer */}
      {activeStoryIndex !== null && viewerStories.length > 0 && (
        <StoryViewer
          stories={viewerStories}
          initialIndex={activeStoryIndex}
          myId={myId}
          onClose={() => {
            setActiveStoryIndex(null);
            setActiveHighlightIndex(null);
          }}
          prevHighlight={
            activeHighlightIndex !== null && activeHighlightIndex > 0
              ? {
                  title: highlights[activeHighlightIndex - 1].title,
                  coverUrl: highlights[activeHighlightIndex - 1].coverUrl,
                  time: highlights[activeHighlightIndex - 1].items[0]?.time,
                  onSelect: () => {
                    const prevIdx = activeHighlightIndex - 1;
                    setActiveHighlightIndex(prevIdx);
                    setViewerStories(highlights[prevIdx].items);
                    setActiveStoryIndex(0);
                  },
                }
              : null
          }
          nextHighlight={
            activeHighlightIndex !== null &&
            activeHighlightIndex < highlights.length - 1
              ? {
                  title: highlights[activeHighlightIndex + 1].title,
                  coverUrl: highlights[activeHighlightIndex + 1].coverUrl,
                  time: highlights[activeHighlightIndex + 1].items[0]?.time,
                  onSelect: () => {
                    const nextIdx = activeHighlightIndex + 1;
                    setActiveHighlightIndex(nextIdx);
                    setViewerStories(highlights[nextIdx].items);
                    setActiveStoryIndex(0);
                  },
                }
              : null
          }
        />
      )}

      {/* Notifikasi Toast */}
      {menuToast && (
        <div className="fixed bottom-20 left-1/2 z-[90] -translate-x-1/2 rounded-full bg-black/85 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {menuToast}
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen w-full items-center justify-center bg-white">
          <Loader2 className="h-6 w-6 animate-spin text-neutral-500" />
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}