export type FilterKey = "all" | "likes" | "comments" | "follows" | "system";
export type GroupKey = "Minggu ini" | "Bulan ini" | "Sebelumnya";

export interface NotificationItem {
  id: string;
  category: Exclude<FilterKey, "all">;
  group: GroupKey;
  userId?: string;
  username?: string;
  avatarUrl?: string | null;
  isSystem?: boolean;
  message: string;
  time: string;
  createdAt: string;
  postThumb?: string | null;
  isVideoThumb?: boolean;
  hasFollowBtn?: boolean;
}

export interface RawProfile {
  id?: string;
  username: string;
  avatar_url: string | null;
}

export interface RawPostRow {
  id: string;
  media_urls: string[] | null;
  likes: {
    user_id: string;
    created_at?: string;
    profiles?: RawProfile | null;
  }[];
  comments: {
    id: string;
    user_id: string;
    content: string;
    created_at: string;
    profiles?: RawProfile | null;
  }[];
}

export interface RawFollowerRow {
  follower_id: string;
  created_at: string;
  profiles?: RawProfile | null;
}

export interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}