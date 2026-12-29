export interface PostProfile {
  username: string;
  full_name: string | null;
  avatar_url: string | null;
}

export interface PostComment {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles: PostProfile | null;
}

export interface FeedPost {
  id: string;
  user_id: string;
  caption: string | null;
  media_urls: string[];
  created_at: string;
  profiles: PostProfile | null;
  likes: { user_id: string }[];
  bookmarks: { user_id: string }[];
  comments: PostComment[];
}

export interface EditableMediaItem {
  url: string;
  file?: File;
  isVideo?: boolean;
}

export interface PostDetailModalProps {
  post: FeedPost | null;
  myId: string | null;
  isFollowing: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onPrevPost: () => void;
  onNextPost: () => void;
  onClose: () => void;
  onToggleLike: (post: FeedPost, forceLike?: boolean) => void;
  onToggleBookmark: (post: FeedPost) => void;
  onToggleFollow: (targetUserId: string) => void;
  onReportPost: (postId: string) => void;
  onAddComment: (postId: string, content: string) => Promise<boolean>;
  onUpdatePost?: (
    postId: string,
    newCaption: string,
    newMediaUrls: string[],
  ) => Promise<boolean>;
  onDeletePost?: (postId: string) => Promise<boolean>;
}