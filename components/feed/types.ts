export interface DbStory {
  id: string;
  user_id: string;
  media_url: string;
  caption: string | null;
  created_at: string;
  profiles: {
    username: string;
    avatar_url: string | null;
  } | null;
}

export interface StoryGroup {
  userId: string;
  username: string;
  avatar: string;
  firstIndex: number;
  count: number;
}