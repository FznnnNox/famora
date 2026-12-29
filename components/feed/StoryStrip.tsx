"use client";

import { StoryGroup } from "./types";

interface StoryStripProps {
  storyGroups: StoryGroup[];
  onSelectStory: (userId: string) => void;
}

export default function StoryStrip({
  storyGroups,
  onSelectStory,
}: StoryStripProps) {
  if (storyGroups.length === 0) return null;

  return (
    <section className="mb-8">
      <h2 className="mb-4 text-lg font-bold tracking-tight text-black">
        Untuk Anda
      </h2>

      <div className="no-scrollbar flex items-center gap-4 overflow-x-auto pb-2">
        {storyGroups.map((group) => (
          <button
            key={group.userId}
            type="button"
            onClick={() => onSelectStory(group.userId)}
            className="flex w-[76px] shrink-0 flex-col items-center gap-1.5"
          >
            <div className="relative h-[72px] w-[72px] rounded-full border-[2.5px] border-red-600 p-0.5 transition-transform hover:scale-105">
              <div className="relative h-full w-full overflow-hidden rounded-full bg-neutral-100">
                <img
                  src={group.avatar}
                  alt={group.username}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <span className="w-full truncate text-center text-xs text-black">
              {group.username}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}