"use client";

import { useCallback, useEffect, useState } from "react";
import type { FeedPost } from "@/components/post-detail/types";
import { createClient } from "@/lib/supabase/client";
import { isVideoUrl } from "./utils";

export function useReelsData() {
  const [reels, setReels] = useState<FeedPost[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState<Record<string, boolean>>({});

  const loadReels = useCallback(async () => {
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
      console.error("Gagal memuat reels:", error.message);
      setReels([]);
    } else if (data) {
      const videoPosts = (data as unknown as FeedPost[]).filter((post) =>
        (post.media_urls || []).some((url) => isVideoUrl(url)),
      );
      setReels(videoPosts);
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
    loadReels();

    const handleRefresh = () => loadReels();
    window.addEventListener("famora:post-created", handleRefresh);
    window.addEventListener("famora:post-updated", handleRefresh);
    return () => {
      window.removeEventListener("famora:post-created", handleRefresh);
      window.removeEventListener("famora:post-updated", handleRefresh);
    };
  }, [loadReels]);

  useEffect(() => {
    const handleFollowSync = () => syncFollowing();
    window.addEventListener("famora:follow-updated", handleFollowSync);
    return () => {
      window.removeEventListener("famora:follow-updated", handleFollowSync);
    };
  }, [syncFollowing]);

  const toggleLike = useCallback(
    async (post: FeedPost, forceLike = false) => {
      if (!myId) return;
      const alreadyLiked = post.likes.some((l) => l.user_id === myId);
      if (forceLike && alreadyLiked) return;

      const supabase = createClient();

      setReels((prev) =>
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
        await supabase
          .from("likes")
          .insert({ post_id: post.id, user_id: myId });
      }
    },
    [myId],
  );

  const toggleBookmark = useCallback(
    async (post: FeedPost) => {
      if (!myId) return;
      const supabase = createClient();
      const alreadySaved = post.bookmarks.some((b) => b.user_id === myId);

      setReels((prev) =>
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
    },
    [myId],
  );

  const toggleFollow = useCallback(
    async (targetUserId: string) => {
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
    },
    [myId, following],
  );

  const submitComment = useCallback(
    async (postId: string, content: string) => {
      if (!myId || !content.trim()) return false;
      const supabase = createClient();

      const { error } = await supabase.from("comments").insert({
        post_id: postId,
        user_id: myId,
        content: content.trim(),
      });

      if (!error) {
        await loadReels();
        return true;
      }
      return false;
    },
    [myId, loadReels],
  );

  const updatePost = useCallback(
    async (postId: string, newCaption: string, newMediaUrls: string[]) => {
      if (!myId) return false;
      const supabase = createClient();

      const { data, error } = await supabase
        .from("posts")
        .update({ caption: newCaption, media_urls: newMediaUrls })
        .eq("id", postId)
        .eq("user_id", myId)
        .select("id, caption, media_urls");

      if (error || !data || data.length === 0) {
        console.error("Gagal mengubah reels:", error?.message);
        return false;
      }

      setReels((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, caption: newCaption, media_urls: newMediaUrls }
            : p,
        ),
      );
      window.dispatchEvent(new Event("famora:post-updated"));
      return true;
    },
    [myId],
  );

  const deletePost = useCallback(
    async (postId: string) => {
      if (!myId) return false;
      const supabase = createClient();

      const { error } = await supabase
        .from("posts")
        .delete()
        .eq("id", postId)
        .eq("user_id", myId);

      if (error) {
        console.error("Gagal menghapus reels:", error.message);
        return false;
      }

      setReels((prev) => prev.filter((p) => p.id !== postId));
      window.dispatchEvent(new Event("famora:post-updated"));
      return true;
    },
    [myId],
  );

  return {
    reels,
    myId,
    loading,
    following,
    toggleLike,
    toggleBookmark,
    toggleFollow,
    submitComment,
    updatePost,
    deletePost,
  };
}