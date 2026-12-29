"use client";

import { User } from "lucide-react";

interface MessageAvatarProps {
  avatarUrl: string | null | undefined;
  alt: string;
  sizeClass: string;
  iconClass: string;
}

export default function MessageAvatar({
  avatarUrl,
  alt,
  sizeClass,
  iconClass,
}: MessageAvatarProps) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={alt}
        className={`${sizeClass} shrink-0 rounded-full border border-neutral-200 object-cover`}
      />
    );
  }

  return (
    <div
      className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-200 text-neutral-500`}
    >
      <User className={`${iconClass} fill-neutral-500 stroke-none`} />
    </div>
  );
}