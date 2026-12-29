"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Clapperboard, Loader2 } from "lucide-react";

import PostDetailModal from "@/components/post-detail/PostDetailModal";
import type { FeedPost } from "@/components/post-detail/types";
import ShareModal from "@/components/share/ShareModal";
import ReelActionsRail from "./ReelActionsRail";
import ReelInfoSidebar from "./ReelInfoSidebar";
import ReelsNavControls from "./ReelsNavControls";
import ReelVideoCard from "./ReelVideoCard";
import { useReelsData } from "./useReelsData";

export default function ReelsFeed() {
  const scrollContainerRef = useRef<HTMLElement>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const {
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
  } = useReelsData();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState<Record<string, boolean>>({});
  const [isMuted, setIsMuted] = useState(true);
  const [heartBurst, setHeartBurst] = useState<string | null>(null);
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [sharePost, setSharePost] = useState<FeedPost | null>(null);

  // Auto-play video yang sedang aktif, pause sisanya + cleanup referensi lokal
  useEffect(() => {
    const mountedVideos: HTMLVideoElement[] = [];

    reels.forEach((reel, idx) => {
      const video = videoRefs.current[reel.id];
      if (!video) return;

      mountedVideos.push(video);

      if (
        idx === currentIndex &&
        !paused[reel.id] &&
        !activePostId &&
        !sharePost
      ) {
        video.muted = isMuted;
        video.play().catch(() => {
          // Abaikan jika browser memblokir autoplay sebelum interaksi
        });
      } else {
        video.pause();
      }
    });

    return () => {
      mountedVideos.forEach((video) => {
        video.pause();
      });
    };
  }, [currentIndex, reels, paused, activePostId, sharePost, isMuted]);

  // Hentikan & bisukan semua video secara sinkron saat pindah halaman atau tab disembunyikan
  useLayoutEffect(() => {
    const container = scrollContainerRef.current;

    const pauseAllVideos = (mute = false) => {
      const nodes = container
        ? Array.from(container.querySelectorAll("video"))
        : [];
      const refNodes = Object.values(videoRefs.current).filter(
        (v): v is HTMLVideoElement => v !== null,
      );
      const uniqueVideos = new Set<HTMLVideoElement>([...nodes, ...refNodes]);

      uniqueVideos.forEach((video) => {
        video.pause();
        if (mute) {
          video.muted = true;
        }
      });
    };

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
  }, [reels.length]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el || el.clientHeight === 0) return;
    const index = Math.round(el.scrollTop / el.clientHeight);
    if (index !== currentIndex) {
      setCurrentIndex(index);
    }
  };

  const scrollToReel = (index: number) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const clampedIndex = Math.max(0, Math.min(index, reels.length - 1));
    el.scrollTo({
      top: clampedIndex * el.clientHeight,
      behavior: "smooth",
    });
    setCurrentIndex(clampedIndex);
  };

  const togglePlayPause = (reelId: string) => {
    const video = videoRefs.current[reelId];
    const nextPaused = !paused[reelId];

    setPaused((prev) => ({ ...prev, [reelId]: nextPaused }));
    if (video) {
      if (nextPaused) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    }
  };

  const handleDoubleTap = (post: FeedPost) => {
    toggleLike(post, true);
    setHeartBurst(post.id);
    setTimeout(() => setHeartBurst(null), 700);
  };

  const handleDeletePost = async (postId: string) => {
    const ok = await deletePost(postId);
    if (ok) setActivePostId(null);
    return ok;
  };

  const activePostIndex = activePostId
    ? reels.findIndex((p) => p.id === activePostId)
    : -1;
  const activePost = activePostIndex >= 0 ? reels[activePostIndex] : null;
  const hasPrevPost = activePostIndex > 0;
  const hasNextPost =
    activePostIndex >= 0 && activePostIndex < reels.length - 1;

  if (loading) {
    return (
      <div className="flex h-screen flex-1 items-center justify-center bg-white">
        <Loader2 className="h-6 w-6 animate-spin text-neutral-500" />
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="flex h-screen flex-1 flex-col items-center justify-center bg-white px-6 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 text-neutral-500">
          <Clapperboard className="h-7 w-7" strokeWidth={1.8} />
        </div>
        <p className="text-base font-bold text-black">Belum ada Reels</p>
        <p className="mt-1 max-w-xs text-xs text-neutral-500">
          Unggah video melalui tombol tambah (+) di sidebar untuk mulai berbagi
          Reels di keluargamu.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="relative h-screen flex-1 bg-white">
        <main
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="no-scrollbar h-screen w-full snap-y snap-mandatory overflow-y-scroll"
        >
          {reels.map((reel) => {
            const isLiked = myId
              ? reel.likes.some((l) => l.user_id === myId)
              : false;
            const isBookmarked = myId
              ? reel.bookmarks.some((b) => b.user_id === myId)
              : false;
            const isOwner = myId === reel.user_id;
            const isFollowed = !!following[reel.user_id];

            return (
              <section
                key={reel.id}
                className="flex h-screen w-full snap-start items-center justify-center px-4 pb-20 pt-6 sm:py-8"
              >
                <div className="flex h-full max-h-[680px] w-full items-end justify-center gap-4 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-6">
                  <ReelInfoSidebar
                    reel={reel}
                    myId={myId}
                    isOwner={isOwner}
                    isFollowed={isFollowed}
                    onToggleFollow={toggleFollow}
                  />

                  <ReelVideoCard
                    reel={reel}
                    myId={myId}
                    isOwner={isOwner}
                    isFollowed={isFollowed}
                    isPaused={!!paused[reel.id]}
                    isMuted={isMuted}
                    showHeartBurst={heartBurst === reel.id}
                    videoRef={(el) => {
                      videoRefs.current[reel.id] = el;
                    }}
                    onTogglePlayPause={() => togglePlayPause(reel.id)}
                    onDoubleTap={() => handleDoubleTap(reel)}
                    onToggleMute={() => setIsMuted((prev) => !prev)}
                    onToggleFollow={toggleFollow}
                  />

                  <ReelActionsRail
                    reel={reel}
                    isLiked={isLiked}
                    isBookmarked={isBookmarked}
                    onToggleLike={() => toggleLike(reel)}
                    onOpenDetail={() => setActivePostId(reel.id)}
                    onToggleBookmark={() => toggleBookmark(reel)}
                    onShare={() => setSharePost(reel)}
                  />
                </div>
              </section>
            );
          })}
        </main>

        <ReelsNavControls
          isFirst={currentIndex === 0}
          isLast={currentIndex >= reels.length - 1}
          onPrev={() => scrollToReel(currentIndex - 1)}
          onNext={() => scrollToReel(currentIndex + 1)}
        />
      </div>

      <PostDetailModal
        post={activePost}
        myId={myId}
        isFollowing={activePost ? !!following[activePost.user_id] : false}
        hasPrev={hasPrevPost}
        hasNext={hasNextPost}
        onPrevPost={() => {
          if (hasPrevPost) setActivePostId(reels[activePostIndex - 1].id);
        }}
        onNextPost={() => {
          if (hasNextPost) setActivePostId(reels[activePostIndex + 1].id);
        }}
        onClose={() => setActivePostId(null)}
        onToggleLike={toggleLike}
        onToggleBookmark={toggleBookmark}
        onToggleFollow={toggleFollow}
        onReportPost={() => setActivePostId(null)}
        onAddComment={submitComment}
        onUpdatePost={updatePost}
        onDeletePost={handleDeletePost}
      />

      <ShareModal
        isOpen={!!sharePost}
        onClose={() => setSharePost(null)}
        postId={sharePost?.id || null}
        caption={sharePost?.caption}
        authorUsername={sharePost?.profiles?.username}
        myId={myId}
      />
    </>
  );
}