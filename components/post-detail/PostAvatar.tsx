"use client";

import { User } from "lucide-react";

interface PostAvatarProps {
  url: string | null | undefined;
  alt: string;
}

export default function PostAvatar({ url, alt }: PostAvatarProps) {
  if (url) {
    return (
      <img
        src={url}
        alt={alt}
        className="h-8 w-8 shrink-0 rounded-full border border-neutral-200 object-cover"
      />
    );
  }

  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-neutral-500">
      <User className="mt-1 h-6 w-6 fill-neutral-500 stroke-none" />
    </div>
  );
}