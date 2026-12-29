import type { FilterKey, GroupKey } from "./types";

export const NOTIFICATION_FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "likes", label: "Suka" },
  { key: "comments", label: "Komentar" },
  { key: "follows", label: "Mengikuti" },
  { key: "system", label: "Sistem" },
];

export const NOTIFICATION_GROUPS: GroupKey[] = [
  "Minggu ini",
  "Bulan ini",
  "Sebelumnya",
];

export function isVideoUrl(url: string) {
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url);
}

export function formatTimeAgo(dateStr: string) {
  const diffSec = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diffSec < 60) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}j`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay}h`;
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

export function getGroup(dateStr: string): GroupKey {
  const diffDays =
    (Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays <= 7) return "Minggu ini";
  if (diffDays <= 30) return "Bulan ini";
  return "Sebelumnya";
}