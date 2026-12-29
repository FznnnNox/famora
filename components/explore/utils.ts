export interface ProfileResult {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
}

export function isVideoUrl(url: string) {
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url);
}