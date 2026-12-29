"use client";

import { Clapperboard, Heart, Layers, Loader2, MessageCircle } from "lucide-react";

import type { FeedPost } from "@/components/post-detail/types";
import { isVideoUrl } from "./utils";

interface ExploreGridProps {
  items: FeedPost[];
  loading: boolean;
  query: string;
  onSelectPost: (postId: string) => void;
}

export default function ExploreGrid({
  items,
  loading,
  query,
  onSelectPost,
}: ExploreGridProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-neutral-500" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-20 text-center text-sm text-neutral-500">
        {query.trim()
          ? `Tidak ada postingan untuk "${query}".`
          : "Belum ada postingan untuk dijelajahi."}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-0.5 overflow-hidden rounded-xl sm:gap-1">
      {items.map((post) => {
        const mediaUrls = post.media_urls || [];
        const firstUrl = mediaUrls[0] || "";
        const isVideo = isVideoUrl(firstUrl);
        const isCarousel = !isVideo && mediaUrls.length > 1;
        const username = post.profiles?.username || "user";

        return (
          <button
            key={post.id}
            type="button"
            onClick={() => onSelectPost(post.id)}
            className="group relative aspect-[3/4] w-full overflow-hidden bg-neutral-100 focus:outline-none"
          >
            {firstUrl ? (
              isVideo ? (
                <video
                  src={firstUrl}
                  muted
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <img
                  src={firstUrl}
                  alt={post.caption || `Postingan dari ${username}`}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              )
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-neutral-200 text-xs text-neutral-500">
                Tanpa media
              </div>
            )}

            {/* Ikon Tipe Konten di Pojok Kanan Atas */}
            {isVideo && (
              <div className="absolute right-2.5 top-2.5 text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                <Clapperboard className="h-5 w-5" strokeWidth={2} />
              </div>
            )}
            {isCarousel && (
              <div className="absolute right-2.5 top-2.5 text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                <Layers className="h-5 w-5" strokeWidth={2} />
              </div>
            )}

            {/* Hover Overlay Likes & Komentar */}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/35 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 sm:flex-row sm:gap-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold sm:text-sm">
                <Heart className="h-4 w-4 fill-white sm:h-5 sm:w-5" />
                <span>{post.likes.length.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold sm:text-sm">
                <MessageCircle className="h-4 w-4 fill-white sm:h-5 sm:w-5" />
                <span>
                  {(post.comments?.length || 0).toLocaleString("id-ID")}
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}