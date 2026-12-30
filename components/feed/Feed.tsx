"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import StoryViewer from "@/components/StoryViewer";
import PostDetailModal from "@/components/post-detail/PostDetailModal";
import type { FeedPost } from "@/components/post-detail/types";
import ShareModal from "@/components/share/ShareModal";
import UploadProgressBar, {
  UPLOAD_PROGRESS_EVENT,
  type UploadProgressDetail,
} from "@/components/UploadProgressBar";
import StoryStrip from "./StoryStrip";
import PostCard from "./PostCard";
import { useFeedData } from "./useFeedData";

export default function Feed() {
  const mainRef = useRef<HTMLElement>(null);

  const {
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
  } = useFeedData();

  const [activeStoryUserId, setActiveStoryUserId] = useState<string | null>(
    null
  );
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [sharePost, setSharePost] = useState<FeedPost | null>(null);

  const [uploadState, setUploadState] = useState<UploadProgressDetail>({
    visible: false,
    progress: 0,
    status: "uploading",
    thumbnailUrl: null,
  });

  useEffect(() => {
    const handleUploadProgress = (event: Event) => {
      const customEvent = event as CustomEvent<UploadProgressDetail>;
      if (customEvent.detail) {
        setUploadState(customEvent.detail);
      }
    };

    window.addEventListener(UPLOAD_PROGRESS_EVENT, handleUploadProgress);
    return () =>
      window.removeEventListener(UPLOAD_PROGRESS_EVENT, handleUploadProgress);
  }, []);

  useEffect(() => {
    if (!openMenuId) return;
    const handleOutside = () => setOpenMenuId(null);
    window.addEventListener("click", handleOutside);
    return () => window.removeEventListener("click", handleOutside);
  }, [openMenuId]);

  useLayoutEffect(() => {
    const container = mainRef.current;

    const pauseAllVideos = (mute = false) => {
      if (!container) return;
      container.querySelectorAll("video").forEach((video) => {
        video.pause();
        if (mute) {
          video.muted = true;
        }
      });
    };

    if (
      activePostId !== null ||
      activeStoryUserId !== null ||
      sharePost !== null
    ) {
      pauseAllVideos(false);
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseAllVideos(false);
      }
    };

    const handlePageHide = () => {
      pauseAllVideos(true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      pauseAllVideos(true);
    };
  }, [activePostId, activeStoryUserId, sharePost, posts.length]);

  const handleDelete = async (postId: string) => {
    const ok = await deletePost(postId);
    if (ok) setActivePostId(null);
    return ok;
  };

  const activePostIndex = activePostId
    ? posts.findIndex((p) => p.id === activePostId)
    : -1;
  const activePost = activePostIndex >= 0 ? posts[activePostIndex] : null;
  const hasPrevPost = activePostIndex > 0;
  const hasNextPost =
    activePostIndex >= 0 && activePostIndex < posts.length - 1;

  return (
    <>
      <main
        ref={mainRef}
        className="w-full max-w-[630px] flex-1 px-4 pb-24 pt-6 sm:px-6"
      >
        <StoryStrip
          storyGroups={storyGroups}
          onSelectStory={setActiveStoryUserId}
        />

        {uploadState.visible && (
          <div className="mb-5 overflow-hidden rounded-xl border border-neutral-200 shadow-xs">
            <UploadProgressBar
              visible={uploadState.visible}
              progress={uploadState.progress}
              status={uploadState.status}
              thumbnailUrl={uploadState.thumbnailUrl}
              errorMessage={uploadState.errorMessage}
            />
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-neutral-500" />
          </div>
        ) : posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 px-6 py-16 text-center">
            <p className="text-base font-bold text-black">
              Belum ada postingan
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Klik tombol tambah (+) di sidebar untuk membagikan momen pertama
              keluargamu.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                myId={myId}
                isFollowing={!!following[post.user_id]}
                isMenuOpen={openMenuId === post.id}
                isReported={reportedNotice === post.id}
                onToggleMenu={setOpenMenuId}
                onOpenDetail={setActivePostId}
                onToggleFollow={toggleFollow}
                onToggleLike={toggleLike}
                onToggleBookmark={toggleBookmark}
                onReportPost={reportPost}
                onHidePost={hidePost}
                onAddComment={submitComment}
                onShare={() => setSharePost(post)}
              />
            ))}
          </div>
        )}
      </main>

      <PostDetailModal
        post={activePost}
        myId={myId}
        isFollowing={activePost ? !!following[activePost.user_id] : false}
        hasPrev={hasPrevPost}
        hasNext={hasNextPost}
        onPrevPost={() => {
          if (hasPrevPost) setActivePostId(posts[activePostIndex - 1].id);
        }}
        onNextPost={() => {
          if (hasNextPost) setActivePostId(posts[activePostIndex + 1].id);
        }}
        onClose={() => setActivePostId(null)}
        onToggleLike={toggleLike}
        onToggleBookmark={toggleBookmark}
        onToggleFollow={toggleFollow}
        onReportPost={reportPost}
        onAddComment={submitComment}
        onUpdatePost={updatePost}
        onDeletePost={handleDelete}
      />

      <ShareModal
        isOpen={!!sharePost}
        onClose={() => setSharePost(null)}
        postId={sharePost?.id || null}
        caption={sharePost?.caption}
        authorUsername={sharePost?.profiles?.username}
        myId={myId}
      />

      {activeStoryUserId !== null && (
        <StoryViewer
          stories={stories.filter((s) => s.userId === activeStoryUserId)}
          initialIndex={0}
          myId={myId}
          onClose={() => setActiveStoryUserId(null)}
        />
      )}
    </>
  );
}