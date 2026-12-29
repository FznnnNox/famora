"use client";

import Link from "next/link";
import {
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Send,
  User,
} from "lucide-react";
import type { FeedPost } from "@/components/post-detail/types";

interface ReelActionsRailProps {
  reel: FeedPost;
  isLiked: boolean;
  isBookmarked: boolean;
  onToggleLike: () => void;
  onOpenDetail: () => void;
  onToggleBookmark: () => void;
  onShare: () => void;
}

export default function ReelActionsRail({
  reel,
  isLiked,
  isBookmarked,
  onToggleLike,
  onOpenDetail,
  onToggleBookmark,
  onShare,
}: ReelActionsRailProps) {
  const author = reel.profiles;
  const username = author?.username || "user";

  return (
    <div className="flex shrink-0 flex-col items-center gap-5 justify-self-start pb-1 text-black">
      <button
        type="button"
        onClick={onToggleLike}
        className="flex flex-col items-center gap-1 transition-transform active:scale-125"
        aria-label="Suka"
      >
        <Heart
          className={`h-6 w-6 ${
            isLiked ? "fill-red-600 text-red-600" : "text-black"
          }`}
          strokeWidth={1.8}
        />
        <span className="text-xs font-medium">
          {reel.likes.length.toLocaleString("id-ID")}
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenDetail}
        className="flex flex-col items-center gap-1 hover:opacity-70"
        aria-label="Komentar"
      >
        <MessageCircle className="h-6 w-6" strokeWidth={1.8} />
        <span className="text-xs font-medium">
          {(reel.comments?.length || 0).toLocaleString("id-ID")}
        </span>
      </button>

      <button
        type="button"
        onClick={onShare}
        className="flex flex-col items-center gap-1 hover:opacity-70"
        aria-label="Bagikan"
      >
        <Send className="h-6 w-6" strokeWidth={1.8} />
      </button>

      <button
        type="button"
        onClick={onToggleBookmark}
        className="transition-transform active:scale-125"
        aria-label="Simpan"
      >
        <Bookmark
          className={`h-6 w-6 ${
            isBookmarked ? "fill-black text-black" : "text-black"
          }`}
          strokeWidth={1.8}
        />
      </button>

      <button
        type="button"
        onClick={onOpenDetail}
        className="hover:opacity-70"
        aria-label="Lainnya"
      >
        <MoreHorizontal className="h-6 w-6" />
      </button>

      <Link
        href={`/profile/${username}`}
        aria-label="Audio"
        className="relative mt-1 h-8 w-8 overflow-hidden rounded-lg border-2 border-neutral-300 bg-black text-white"
      >
        {author?.avatar_url ? (
          <img
            src={author.avatar_url}
            alt="Audio cover"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <User className="h-4 w-4" />
          </div>
        )}
      </Link>
    </div>
  );
}