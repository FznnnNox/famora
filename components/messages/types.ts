export interface ProfileItem {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  family_id: string | null;
}

export interface DbMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
  deleted_by_sender?: boolean;
  deleted_by_receiver?: boolean;
  delivered_at?: string | null;
  read_at?: string | null;
}

export interface ConversationItem {
  member: ProfileItem;
  lastMsg: DbMessage | null;
  unreadCount: number;
}

export type ChatThemeKey =
  | "default"
  | "ocean"
  | "sunset"
  | "forest"
  | "berry"
  | "mono";

export interface ChatPeerSettings {
  muted?: boolean;
  nickname?: string;
  theme?: ChatThemeKey;
  blocked?: boolean;
}