"use client";

import Link from "next/link";
import { Music, User } from "lucide-react";
import type { FeedPost } from "@/components/post-detail/types";
import { formatTimeAgo } from "./utils";

interface ReelInfoSidebarProps {
  reel: FeedPost;
  myId: string | null;
  isOwner: boolean;
  isFollowed: boolean;
  onToggleFollow: (userId: string) => void;
}

export default function ReelInfoSidebar({
  reel,
  myId,
  isOwner,
  isFollowed,
  onToggleFollow,
}: ReelInfoSidebarProps) {
  const author = reel.profiles;
  const username = author?.username || "user";

  return (
    <div className="hidden w-full max-w-[280px] flex-col gap-3 justify-self-end pb-2 md:flex">
      <div className="flex items-center gap-3">
        <Link
          href={`/profile/${username}`}
          className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-neutral-200 bg-black text-white"
        >
          {author?.avatar_url ? (
            <img
              src={author.avatar_url}
              alt={username}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <User className="h-5 w-5" />
            </div>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Link
              href={`/profile/${username}`}
              className="truncate text-sm font-bold text-black hover:underline"
            >
              {username}
            </Link>
            <span className="text-neutral-400">•</span>
            <span className="text-xs text-neutral-500">
              {formatTimeAgo(reel.created_at)}
            </span>
            {myId && !isOwner && (
              <button
                type="button"
                onClick={() => onToggleFollow(reel.user_id)}
                className={`ml-1 text-xs font-semibold hover:opacity-75 ${
                  isFollowed ? "text-neutral-500" : "text-red-600"
                }`}
              >
                {isFollowed ? "Mengikuti" : "Ikuti"}
              </button>
            )}
          </div>

          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-500">
            <Music className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Audio asli • {username}</span>
          </div>
        </div>
      </div>

      {reel.caption && (
        <p className="whitespace-pre-line text-sm leading-snug text-black">
          {reel.caption}
        </p>
      )}
    </div>
  );
}