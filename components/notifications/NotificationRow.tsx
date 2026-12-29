"use client";

import Link from "next/link";
import { Infinity as InfinityIcon, Play, User } from "lucide-react";

import type { NotificationItem } from "./types";

interface NotificationRowProps {
  item: NotificationItem;
  isFollowingBack: boolean;
  isBusy: boolean;
  onClose: () => void;
  onToggleFollowBack: (targetUserId: string) => void;
}

export default function NotificationRow({
  item,
  isFollowingBack,
  isBusy,
  onClose,
  onToggleFollowBack,
}: NotificationRowProps) {
  return (
    <div className="flex items-center gap-3">
      {item.isSystem ? (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-black">
          <InfinityIcon className="h-6 w-6" strokeWidth={2} />
        </div>
      ) : (
        <Link
          href={`/profile/${item.username}`}
          onClick={onClose}
          className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-neutral-200 bg-neutral-100"
        >
          {item.avatarUrl ? (
            <img
              src={item.avatarUrl}
              alt={item.username || "User"}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-neutral-500">
              <User className="h-5 w-5" />
            </div>
          )}
        </Link>
      )}

      <p className="min-w-0 flex-1 text-sm leading-snug text-neutral-800">
        {item.username && (
          <Link
            href={`/profile/${item.username}`}
            onClick={onClose}
            className="font-semibold text-black hover:underline"
          >
            {item.username}{" "}
          </Link>
        )}
        <span className="break-words">{item.message}</span>{" "}
        <span className="text-neutral-400">{item.time}</span>
      </p>

      {item.postThumb && (
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
          {item.isVideoThumb ? (
            <>
              <video
                src={item.postThumb}
                muted
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                <Play className="h-3.5 w-3.5 fill-white text-white" />
              </div>
            </>
          ) : (
            <img
              src={item.postThumb}
              alt="Postingan"
              className="h-full w-full object-cover"
            />
          )}
        </div>
      )}

      {item.hasFollowBtn && item.userId && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onToggleFollowBack(item.userId!)}
          className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
            isFollowingBack
              ? "bg-neutral-100 text-black hover:bg-neutral-200"
              : "bg-black text-white hover:bg-neutral-800"
          }`}
        >
          {isFollowingBack ? "Mengikuti" : "Ikuti balik"}
        </button>
      )}
    </div>
  );
}