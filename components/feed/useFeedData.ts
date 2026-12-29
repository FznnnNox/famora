"use client";

import { useCallback, useEffect, useState } from "react";
import { StoryItem } from "@/components/StoryViewer";
import { FeedPost } from "@/components/post-detail/types";
import { createClient } from "@/lib/supabase/client";
import { DbStory, StoryGroup } from "./types";
import { formatTimeAgo } from "./utils";

export function useFeedData() {
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [storyGroups, setStoryGroups] = useState<StoryGroup[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState<Record<string, boolean>>({});
  const [reportedNotice, setReportedNotice] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    setMyId(user?.id || null);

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
      console.error("Gagal memuat feed:", error.message);
    } else if (data) {
      setPosts(data as unknown as FeedPost[]);
    }

    setLoading(false);
  }, []);

  const loadStories = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setStories([]);
      setStoryGroups([]);
      setFollowing({});
      return;
    }

    const { data: followRows, error: followError } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", user.id);

    if (followError) {
      console.error("Gagal memuat daftar follow:", followError.message);
    }

    const followMap: Record<string, boolean> = {};
    const allowedUserIds = new Set<string>([user.id]);

    for (const row of followRows || []) {
      followMap[row.following_id] = true;
      allowedUserIds.add(row.following_id);
    }
    setFollowing(followMap);

    const { data, error } = await supabase
      .from("stories")
      .select(
        `
        id,
        user_id,
        media_url,
        caption,
        created_at,
        profiles:user_id ( username, avatar_url )
      `,
      )
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Gagal memuat story:", error.message);
      return;
    }

    const rows = ((data || []) as unknown as DbStory[]).filter((row) =>
      allowedUserIds.has(row.user_id),
    );

    const groupedMap = new Map<string, DbStory[]>();
    for (const row of rows) {
      const existing = groupedMap.get(row.user_id) || [];
      existing.push(row);
      groupedMap.set(row.user_id, existing);
    }

    const orderedStories: StoryItem[] = [];
    const groups: StoryGroup[] = [];
    let runningId = 1000;

    groupedMap.forEach((userRows, userId) => {
      const firstIndex = orderedStories.length;
      const latest = userRows[0];
      const username = latest.profiles?.username || "user";
      const avatar = latest.profiles?.avatar_url || latest.media_url;
      const chronological = [...userRows].reverse();

      for (const s of chronological) {
        orderedStories.push({
          id: runningId++,
          dbId: s.id,
          userId: s.user_id,
          username: s.profiles?.username || "user",
          avatar: s.profiles?.avatar_url || s.media_url,
          media: s.media_url,
          time: formatTimeAgo(s.created_at),
        });
      }

      groups.push({
        userId,
        username,
        avatar,
        firstIndex,
        count: chronological.length,
      });
    });

    setStories(orderedStories);
    setStoryGroups(groups);
  }, []);

  useEffect(() => {
    loadStories();

    window.addEventListener("famora:story-created", loadStories);
    window.addEventListener("famora:follow-updated", loadStories);
    return () => {
      window.removeEventListener("famora:story-created", loadStories);
      window.removeEventListener("famora:follow-updated", loadStories);
    };
  }, [loadStories]);

  useEffect(() => {
    loadPosts();

    window.addEventListener("famora:post-created", loadPosts);
    window.addEventListener("famora:post-updated", loadPosts);
    return () => {
      window.removeEventListener("famora:post-created", loadPosts);
      window.removeEventListener("famora:post-updated", loadPosts);
    };
  }, [loadPosts]);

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

  const toggleLike = useCallback(
    async (post: FeedPost, forceLike = false) => {
      if (!myId) return;
      const alreadyLiked = post.likes.some((l) => l.user_id === myId);
      if (forceLike && alreadyLiked) return;

      const supabase = createClient();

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
    },
    [myId],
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
        await loadPosts();
        return true;
      }
      return false;
    },
    [myId, loadPosts],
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

      if (error) {
        console.error("Gagal mengubah postingan:", error.message);
        return false;
      }

      if (!data || data.length === 0) {
        console.error(
          "Update ditolak oleh RLS atau postingan tidak ditemukan.",
        );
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
        console.error("Gagal menghapus postingan:", error.message);
        return false;
      }

      setPosts((prev) => prev.filter((p) => p.id !== postId));
      window.dispatchEvent(new Event("famora:post-updated"));
      return true;
    },
    [myId],
  );

  const hidePost = useCallback((postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  }, []);

  const reportPost = useCallback((postId: string) => {
    setReportedNotice(postId);
    setTimeout(() => {
      setReportedNotice((prev) => (prev === postId ? null : prev));
    }, 2500);
  }, []);

  return {
    posts,
    stories,
    storyGroups,
    myId,
    loading,
    following,
    reportedNotice,
    toggleFollow,
    toggleLike,
    toggleBookmark,
    submitComment,
    updatePost,
    deletePost,
    hidePost,
    reportPost,
  };
}