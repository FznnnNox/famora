"use client";

import { ChevronDown, ChevronUp } from "lucide-react";

interface ReelsNavControlsProps {
  isFirst: boolean;
  isLast: boolean;
  onPrev: () => void;
  onNext: () => void;
}

export default function ReelsNavControls({
  isFirst,
  isLast,
  onPrev,
  onNext,
}: ReelsNavControlsProps) {
  return (
    <div className="fixed right-6 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-3 md:flex">
      <button
        type="button"
        onClick={onPrev}
        disabled={isFirst}
        aria-label="Reels sebelumnya"
        className={`flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-[0_2px_12px_rgba(0,0,0,0.12)] transition-all ${
          isFirst
            ? "cursor-default text-neutral-300"
            : "text-black hover:scale-105 hover:bg-neutral-50"
        }`}
      >
        <ChevronUp className="h-6 w-6" strokeWidth={1.8} />
      </button>

      <button
        type="button"
        onClick={onNext}
        disabled={isLast}
        aria-label="Reels berikutnya"
        className={`flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-[0_2px_12px_rgba(0,0,0,0.12)] transition-all ${
          isLast
            ? "cursor-default text-neutral-300"
            : "text-black hover:scale-105 hover:bg-neutral-50"
        }`}
      >
        <ChevronDown className="h-6 w-6" strokeWidth={1.8} />
      </button>
    </div>
  );
}