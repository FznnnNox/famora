"use client";

import { useCallback, useEffect, useState } from "react";

import PostDetailModal from "@/components/post-detail/PostDetailModal";
import type { FeedPost } from "@/components/post-detail/types";
import { createClient } from "@/lib/supabase/client";
import ExploreGrid from "./ExploreGrid";
import ExploreSearchBar from "./ExploreSearchBar";

export default function ExploreView() {
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [following, setFollowing] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [activePostId, setActivePostId] = useState<string | null>(null);

  const loadExplore = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    setMyId(user?.id || null);

    if (user) {
      const { data: followRows, error: followErr } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", user.id);

      if (!followErr && followRows) {
        const fMap: Record<string, boolean> = {};
        for (const row of followRows) {
          fMap[row.following_id] = true;
        }
        setFollowing(fMap);
      }
    }

    const { data, error } = await supabase
      .from("posts")
      .select(
        `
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
      `,
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Gagal memuat explore:", error.message);
      setPosts([]);
    } else if (data) {
      setPosts(data as unknown as FeedPost[]);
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

    if (!error && data) {
      const fMap: Record<string, boolean> = {};
      for (const row of data) {
        fMap[row.following_id] = true;
      }
      setFollowing(fMap);
    }
  }, [myId]);

  useEffect(() => {
    loadExplore();

    const handleRefresh = () => loadExplore();
    window.addEventListener("famora:post-created", handleRefresh);
    window.addEventListener("famora:post-updated", handleRefresh);
    return () => {
      window.removeEventListener("famora:post-created", handleRefresh);
      window.removeEventListener("famora:post-updated", handleRefresh);
    };
  }, [loadExplore]);

  useEffect(() => {
    const handleFollowSync = () => syncFollowing();
    window.addEventListener("famora:follow-updated", handleFollowSync);
    return () => {
      window.removeEventListener("famora:follow-updated", handleFollowSync);
    };
  }, [syncFollowing]);

  const handleToggleLike = async (post: FeedPost) => {
    if (!myId) return;
    const supabase = createClient();
    const alreadyLiked = post.likes.some((l) => l.user_id === myId);

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== post.id) return p;
        return {
          ...p,
          likes: alreadyLiked
            ? p.likes.filter((l) => l.user_id !== myId)
            : [...p.likes, { user_id: myId }],
        };
      }),
    );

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

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== post.id) return p;
        return {
          ...p,
          bookmarks: alreadySaved
            ? p.bookmarks.filter((b) => b.user_id !== myId)
            : [...p.bookmarks, { user_id: myId }],
        };
      }),
    );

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
  };

  const handleToggleFollow = async (targetUserId: string) => {
    if (!myId || targetUserId === myId) return;
    const supabase = createClient();
    const isCurrentlyFollowing = !!following[targetUserId];

    setFollowing((prev) => ({
      ...prev,
      [targetUserId]: !isCurrentlyFollowing,
    }));

    if (isCurrentlyFollowing) {
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("follower_id", myId)
        .eq("following_id", targetUserId);

      if (error) {
        console.error("Gagal unfollow:", error.message);
        setFollowing((prev) => ({ ...prev, [targetUserId]: true }));
        return;
      }
    } else {
      const { error } = await supabase.from("follows").insert({
        follower_id: myId,
        following_id: targetUserId,
      });

      if (error) {
        console.error("Gagal follow:", error.message);
        setFollowing((prev) => ({ ...prev, [targetUserId]: false }));
        return;
      }
    }

    window.dispatchEvent(new Event("famora:follow-updated"));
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
      await loadExplore();
      return true;
    }
    return false;
  };

  const handleUpdatePost = async (
    postId: string,
    newCaption: string,
    newMediaUrls: string[],
  ) => {
    if (!myId) return false;
    const supabase = createClient();

    const { data, error } = await supabase
      .from("posts")
      .update({ caption: newCaption, media_urls: newMediaUrls })
      .eq("id", postId)
      .eq("user_id", myId)
      .select("id, caption, media_urls");

    if (error || !data || data.length === 0) {
      console.error("Gagal mengubah postingan:", error?.message);
      return false;
    }

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, caption: newCaption, media_urls: newMediaUrls }
          : p,
      ),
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
    setActivePostId(null);
    window.dispatchEvent(new Event("famora:post-updated"));
    return true;
  };

  const normalizedQuery = query.trim().replace(/^@/, "").toLowerCase();
  const filteredItems = posts.filter((post) => {
    if (!normalizedQuery) return true;
    const username = post.profiles?.username?.toLowerCase() || "";
    const fullName = post.profiles?.full_name?.toLowerCase() || "";
    const caption = post.caption?.toLowerCase() || "";
    return (
      username.includes(normalizedQuery) ||
      fullName.includes(normalizedQuery) ||
      caption.includes(normalizedQuery)
    );
  });

  const activePostIndex = activePostId
    ? filteredItems.findIndex((p) => p.id === activePostId)
    : -1;
  const activePost = activePostIndex >= 0 ? filteredItems[activePostIndex] : null;
  const hasPrevPost = activePostIndex > 0;
  const hasNextPost =
    activePostIndex >= 0 && activePostIndex < filteredItems.length - 1;

  return (
    <>
      <main className="flex-1 bg-white px-3 pb-24 pt-5 sm:px-6 md:px-10">
        <div className="mx-auto max-w-[960px]">
          <ExploreSearchBar
            query={query}
            myId={myId}
            following={following}
            onQueryChange={setQuery}
            onToggleFollow={handleToggleFollow}
          />

          <ExploreGrid
            items={filteredItems}
            loading={loading}
            query={query}
            onSelectPost={setActivePostId}
          />
        </div>
      </main>

      <PostDetailModal
        post={activePost}
        myId={myId}
        isFollowing={activePost ? !!following[activePost.user_id] : false}
        hasPrev={hasPrevPost}
        hasNext={hasNextPost}
        onPrevPost={() => {
          if (hasPrevPost) {
            setActivePostId(filteredItems[activePostIndex - 1].id);
          }
        }}
        onNextPost={() => {
          if (hasNextPost) {
            setActivePostId(filteredItems[activePostIndex + 1].id);
          }
        }}
        onClose={() => setActivePostId(null)}
        onToggleLike={handleToggleLike}
        onToggleBookmark={handleToggleBookmark}
        onToggleFollow={handleToggleFollow}
        onReportPost={() => setActivePostId(null)}
        onAddComment={submitComment}
        onUpdatePost={handleUpdatePost}
        onDeletePost={handleDeletePost}
      />
    </>
  );
}