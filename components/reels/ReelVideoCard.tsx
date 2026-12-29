"use client";

import Link from "next/link";
import { Heart, Play, User, Volume2, VolumeX } from "lucide-react";
import type { FeedPost } from "@/components/post-detail/types";
import { isVideoUrl } from "./utils";

interface ReelVideoCardProps {
  reel: FeedPost;
  myId: string | null;
  isOwner: boolean;
  isFollowed: boolean;
  isPaused: boolean;
  isMuted: boolean;
  showHeartBurst: boolean;
  videoRef: (el: HTMLVideoElement | null) => void;
  onTogglePlayPause: () => void;
  onDoubleTap: () => void;
  onToggleMute: () => void;
  onToggleFollow: (userId: string) => void;
}

export default function ReelVideoCard({
  reel,
  myId,
  isOwner,
  isFollowed,
  isPaused,
  isMuted,
  showHeartBurst,
  videoRef,
  onTogglePlayPause,
  onDoubleTap,
  onToggleMute,
  onToggleFollow,
}: ReelVideoCardProps) {
  const author = reel.profiles;
  const username = author?.username || "user";
  const videoUrl = (reel.media_urls || []).find((url) => isVideoUrl(url)) || "";

  return (
    <div
      onClick={onTogglePlayPause}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onDoubleTap();
      }}
      className="relative aspect-[9/16] h-full max-w-full cursor-pointer overflow-hidden rounded-2xl bg-black shadow-lg"
    >
      <video
        ref={videoRef}
        src={videoUrl}
        loop
        muted={isMuted}
        playsInline
        preload="metadata"
        className="h-full w-full object-cover"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/70 via-black/25 to-transparent md:hidden" />

      {isPaused && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs">
            <Play className="ml-1 h-7 w-7 fill-white" />
          </div>
        </div>
      )}

      {showHeartBurst && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Heart className="h-24 w-24 animate-ping fill-white text-white opacity-90" />
        </div>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleMute();
        }}
        aria-label={isMuted ? "Bunyikan" : "Bisukan"}
        className="absolute bottom-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs hover:bg-black/75"
      >
        {isMuted ? (
          <VolumeX className="h-4 w-4" />
        ) : (
          <Volume2 className="h-4 w-4" />
        )}
      </button>

      {/* Info Akun Khusus Mobile */}
      <div className="absolute bottom-4 left-4 right-14 flex flex-col gap-1.5 text-white md:hidden">
        <div className="flex items-center gap-2">
          <Link
            href={`/profile/${username}`}
            onClick={(e) => e.stopPropagation()}
            className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/60 bg-black"
          >
            {author?.avatar_url ? (
              <img
                src={author.avatar_url}
                alt={username}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <User className="h-4 w-4" />
              </div>
            )}
          </Link>
          <Link
            href={`/profile/${username}`}
            onClick={(e) => e.stopPropagation()}
            className="truncate text-sm font-bold"
          >
            {username}
          </Link>
          {myId && !isOwner && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFollow(reel.user_id);
              }}
              className="rounded-md border border-white/60 px-2 py-0.5 text-[11px] font-semibold"
            >
              {isFollowed ? "Mengikuti" : "Ikuti"}
            </button>
          )}
        </div>
        {reel.caption && (
          <p className="line-clamp-2 text-xs leading-snug">{reel.caption}</p>
        )}
      </div>
    </div>
  );
}