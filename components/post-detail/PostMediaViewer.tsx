"use client";

import { ChevronLeft, ChevronRight, Heart } from "lucide-react";
import { isVideoUrl } from "./utils";

interface PostMediaViewerProps {
  images: string[];
  currentSlide: number;
  caption: string | null;
  username: string;
  heartBurst: boolean;
  onChangeSlide: (index: number) => void;
  onDoubleTap: () => void;
}

export default function PostMediaViewer({
  images,
  currentSlide,
  caption,
  username,
  heartBurst,
  onChangeSlide,
  onDoubleTap,
}: PostMediaViewerProps) {
  const currentUrl = images[currentSlide] || "";
  const isCurrentVideo = isVideoUrl(currentUrl);

  return (
    <div
      onDoubleClick={onDoubleTap}
      className="relative aspect-square w-full shrink-0 overflow-hidden bg-black md:aspect-auto md:h-full"
    >
      {currentUrl &&
        (isCurrentVideo ? (
          <video
            key={currentUrl}
            src={currentUrl}
            controls
            playsInline
            loop
            muted
            preload="metadata"
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full bg-black object-contain"
          />
        ) : (
          <img
            src={currentUrl}
            alt={caption || `Postingan dari ${username}`}
            className="h-full w-full cursor-pointer object-cover"
          />
        ))}

      {images.length > 1 && (
        <>
          <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
            {currentSlide + 1}/{images.length}
          </span>

          <button
            type="button"
            onClick={() =>
              onChangeSlide((currentSlide - 1 + images.length) % images.length)
            }
            aria-label="Media sebelumnya"
            className="absolute left-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onChangeSlide((currentSlide + 1) % images.length)}
            aria-label="Media berikutnya"
            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onChangeSlide(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentSlide ? "w-4 bg-white" : "w-1.5 bg-white/60"
                }`}
              />
            ))}
          </div>
        </>
      )}

      {heartBurst && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Heart className="h-24 w-24 animate-ping fill-white text-white opacity-90" />
        </div>
      )}
    </div>
  );
}