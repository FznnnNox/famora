"use client";

import { useRef, useState } from "react";
import {
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Send,
} from "lucide-react";
import PostAvatar from "./PostAvatar";
import { FeedPost } from "./types";
import { formatRelativeTime, formatShortTime } from "./utils";

interface PostCommentsPaneProps {
  post: FeedPost;
  isOwner: boolean;
  isFollowing: boolean;
  isLiked: boolean;
  isBookmarked: boolean;
  menuOpen: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onToggleMenu: () => void;
  onOpenEdit: () => void;
  onOpenDelete: () => void;
  onToggleFollow: (targetUserId: string) => void;
  onToggleLike: (post: FeedPost) => void;
  onToggleBookmark: (post: FeedPost) => void;
  onReportPost: (postId: string) => void;
  onAddComment: (postId: string, content: string) => Promise<boolean>;
  onShare: () => void;
}

export default function PostCommentsPane({
  post,
  isOwner,
  isFollowing,
  isLiked,
  isBookmarked,
  menuOpen,
  canEdit,
  canDelete,
  onToggleMenu,
  onOpenEdit,
  onOpenDelete,
  onToggleFollow,
  onToggleLike,
  onToggleBookmark,
  onReportPost,
  onAddComment,
  onShare,
}: PostCommentsPaneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const author = post.profiles;
  const username = author?.username || "user";
  const sortedComments = [...(post.comments || [])].sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = commentText.trim();
    if (!content || submitting) return;

    setSubmitting(true);
    const ok = await onAddComment(post.id, content);
    if (ok) {
      setCommentText("");
    }
    setSubmitting(false);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col border-t border-neutral-200 bg-white md:border-l md:border-t-0">
      {/* Header Akun */}
      <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <PostAvatar url={author?.avatar_url} alt={username} />
          <span className="truncate text-sm font-bold text-black">
            {username}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!isOwner && (
            <button
              type="button"
              onClick={() => onToggleFollow(post.user_id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                isFollowing
                  ? "bg-black text-white hover:bg-neutral-800"
                  : "bg-neutral-100 text-black hover:bg-neutral-200"
              }`}
            >
              {isFollowing ? "Following" : "Follow"}
            </button>
          )}

          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={onToggleMenu}
              aria-label="Lainnya"
              className="rounded-lg p-1 text-black hover:bg-neutral-100"
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-8 z-20 w-40 overflow-hidden rounded-xl border border-neutral-200 bg-white py-1 shadow-lg">
                {isOwner ? (
                  <>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={onOpenEdit}
                        className="flex w-full items-center px-4 py-2.5 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
                      >
                        Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={onOpenDelete}
                        className="flex w-full items-center px-4 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
                      >
                        Hapus
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMenu();
                      onReportPost(post.id);
                    }}
                    className="flex w-full items-center px-4 py-2.5 text-left text-sm font-medium text-red-500 transition hover:bg-red-50"
                  >
                    Report
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Area Scroll: Caption + Daftar Komentar */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {post.caption && (
          <div className="mb-5 flex items-start gap-3">
            <PostAvatar url={author?.avatar_url} alt={username} />
            <div className="min-w-0 flex-1 text-sm leading-relaxed text-black">
              <p className="whitespace-pre-line break-words">
                <span className="mr-1.5 font-bold">{username}</span>
                {post.caption}
              </p>
              <span className="mt-1.5 block text-xs text-neutral-400">
                {formatShortTime(post.created_at)}
              </span>
            </div>
          </div>
        )}

        {sortedComments.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-bold text-black">Belum ada komentar</p>
            <p className="mt-1 text-xs text-neutral-500">
              Mulai percakapan di postingan ini.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {sortedComments.map((comment) => {
              const cUsername = comment.profiles?.username || "user";
              return (
                <div key={comment.id} className="flex items-start gap-3">
                  <PostAvatar
                    url={comment.profiles?.avatar_url}
                    alt={cUsername}
                  />
                  <div className="min-w-0 flex-1 text-sm leading-snug text-black">
                    <p className="whitespace-pre-line break-words">
                      <span className="mr-1.5 font-bold">{cUsername}</span>
                      {comment.content}
                    </p>
                    <span className="mt-1 block text-xs text-neutral-400">
                      {formatShortTime(comment.created_at)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bagian Bawah: Aksi + Likes + Tanggal + Form Komentar */}
      <div className="shrink-0 border-t border-neutral-200 bg-white">
        <div className="px-4 pb-2.5 pt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onToggleLike(post)}
                aria-label="Suka"
                className="transition-transform active:scale-125"
              >
                <Heart
                  className={`h-6 w-6 ${
                    isLiked ? "fill-red-600 text-red-600" : "text-black"
                  }`}
                  strokeWidth={1.8}
                />
              </button>
              <button
                type="button"
                onClick={() => inputRef.current?.focus()}
                aria-label="Komentar"
                className="text-black hover:opacity-70"
              >
                <MessageCircle className="h-6 w-6" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={onShare}
                aria-label="Bagikan"
                className="text-black hover:opacity-70"
              >
                <Send className="h-5 w-5" strokeWidth={1.8} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleBookmark(post)}
              aria-label="Simpan"
              className="transition-transform active:scale-125"
            >
              <Bookmark
                className={`h-6 w-6 ${
                  isBookmarked ? "fill-black text-black" : "text-black"
                }`}
                strokeWidth={1.8}
              />
            </button>
          </div>

          <p className="mt-2.5 text-sm font-bold text-black">
            {post.likes.length === 0
              ? "Jadilah yang pertama menyukai ini"
              : `${post.likes.length.toLocaleString("id-ID")} suka`}
          </p>
          <p className="mt-0.5 text-xs text-neutral-400">
            {formatRelativeTime(post.created_at)}
          </p>
        </div>

        <form
          onSubmit={handleSubmitComment}
          className="flex items-center gap-3 border-t border-neutral-100 px-4 py-3"
        >
          <input
            ref={inputRef}
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Tambahkan komentar..."
            className="flex-1 bg-transparent text-sm text-black placeholder:text-neutral-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!commentText.trim() || submitting}
            className="text-sm font-bold text-red-600 transition hover:text-red-700 disabled:opacity-40"
          >
            {submitting ? "..." : "Kirim"}
          </button>
        </form>
      </div>
    </div>
  );
}