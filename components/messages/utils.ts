import type { ChatPeerSettings, ChatThemeKey } from "./types";

const CHAT_SEEN_KEY = "famora:chat-seen-map";
const CHAT_SETTINGS_KEY = "famora:chat-settings-map";

export const IMAGE_MSG_PREFIX = "__famora_img__:";
export const VOICE_MSG_PREFIX = "__famora_voice__:";

export function getChatSeenMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CHAT_SEEN_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveChatSeen(userId: string) {
  if (typeof window === "undefined") return;
  const map = getChatSeenMap();
  map[userId] = new Date().toISOString();
  localStorage.setItem(CHAT_SEEN_KEY, JSON.stringify(map));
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

export function formatClockTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const CHAT_THEMES: {
  key: ChatThemeKey;
  label: string;
  bubbleClass: string;
  swatchClass: string;
}[] = [
  {
    key: "default",
    label: "Klasik Biru",
    bubbleClass: "bg-[#4A5DF9] text-white",
    swatchClass: "bg-[#4A5DF9]",
  },
  {
    key: "ocean",
    label: "Samudra",
    bubbleClass: "bg-sky-600 text-white",
    swatchClass: "bg-sky-600",
  },
  {
    key: "sunset",
    label: "Senja",
    bubbleClass: "bg-orange-500 text-white",
    swatchClass: "bg-orange-500",
  },
  {
    key: "forest",
    label: "Hutan",
    bubbleClass: "bg-emerald-600 text-white",
    swatchClass: "bg-emerald-600",
  },
  {
    key: "berry",
    label: "Mawar",
    bubbleClass: "bg-rose-500 text-white",
    swatchClass: "bg-rose-500",
  },
  {
    key: "mono",
    label: "Monokrom",
    bubbleClass: "bg-neutral-900 text-white",
    swatchClass: "bg-neutral-900",
  },
];

export function getChatTheme(themeKey?: ChatThemeKey) {
  return CHAT_THEMES.find((t) => t.key === themeKey) || CHAT_THEMES[0];
}

export function getChatSettingsMap(): Record<string, ChatPeerSettings> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CHAT_SETTINGS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ChatPeerSettings>) : {};
  } catch {
    return {};
  }
}

export function saveChatSettingsMap(map: Record<string, ChatPeerSettings>) {
  if (typeof window === "undefined") return;
  localStorage.setItem(CHAT_SETTINGS_KEY, JSON.stringify(map));
}

export function encodeImageMessage(url: string) {
  return `${IMAGE_MSG_PREFIX}${url}`;
}

export function extractImageUrl(content: string): string | null {
  if (!content.startsWith(IMAGE_MSG_PREFIX)) return null;
  return content.slice(IMAGE_MSG_PREFIX.length).trim() || null;
}

export function encodeVoiceMessage(url: string) {
  return `${VOICE_MSG_PREFIX}${url}`;
}

export function extractVoiceUrl(content: string): string | null {
  if (!content.startsWith(VOICE_MSG_PREFIX)) return null;
  return content.slice(VOICE_MSG_PREFIX.length).trim() || null;
}

export function formatMessagePreview(content: string) {
  if (extractImageUrl(content)) return "Mengirim gambar";
  if (extractVoiceUrl(content)) return "Mengirim pesan suara";
  return content;
}