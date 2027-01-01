"use client";

import { useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Send,
  X,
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

type CommentItem = NonNullable<FeedPost["comments"]>[number];

interface CommentThread {
  parent: CommentItem;
  replies: CommentItem[];
}

function renderCommentWithMentions(content: string) {
  const parts = content.split(/(@[a-zA-Z0-9._]+)/g);
  return parts.map((part, idx) =>
    part.startsWith("@") ? (
      <span key={idx} className="font-medium text-blue-600">
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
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
  const [replyTo, setReplyTo] = useState<{
    username: string;
    parentId: string;
  } | null>(null);
  const [expandedThreads, setExpandedThreads] = useState<
    Record<string, boolean>
  >({});
  const [submitting, setSubmitting] = useState(false);

  const author = post.profiles;
  const username = author?.username || "user";

  // Kelompokkan komentar induk dan balasan (@username) secara otomatis
  const threads = useMemo<CommentThread[]>(() => {
    const sorted = [...(post.comments || [])].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );

    const result: CommentThread[] = [];
    const lastParentByUser = new Map<string, CommentThread>();

    for (const comment of sorted) {
      const match = comment.content.trim().match(/^@([a-zA-Z0-9._]+)\b/);
      const mentionedUser = match?.[1]?.toLowerCase();
      const targetThread = mentionedUser
        ? lastParentByUser.get(mentionedUser)
        : undefined;

      if (targetThread) {
        targetThread.replies.push(comment);
      } else {
        const newThread: CommentThread = { parent: comment, replies: [] };
        result.push(newThread);
        const cUser = comment.profiles?.username?.toLowerCase();
        if (cUser) {
          lastParentByUser.set(cUser, newThread);
        }
      }
    }

    return result;
  }, [post.comments]);

  const toggleThread = (parentId: string) => {
    setExpandedThreads((prev) => ({
      ...prev,
      [parentId]: !prev[parentId],
    }));
  };

  const handleReply = (targetUsername: string, parentId: string) => {
    const mention = `@${targetUsername} `;
    setReplyTo({ username: targetUsername, parentId });
    setCommentText((prev) =>
      prev.startsWith(mention) ? prev : `${mention}${prev.trimStart()}`,
    );
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleCancelReply = () => {
    if (replyTo) {
      const mention = `@${replyTo.username} `;
      setCommentText((prev) =>
        prev.startsWith(mention) ? prev.slice(mention.length) : prev,
      );
    }
    setReplyTo(null);
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = commentText.trim();
    if (!content || submitting) return;

    const activeParentId = replyTo?.parentId;
    setSubmitting(true);
    const ok = await onAddComment(post.id, content);
    if (ok) {
      if (activeParentId) {
        // Otomatis buka daftar balasan setelah mengirim reply
        setExpandedThreads((prev) => ({ ...prev, [activeParentId]: true }));
      }
      setCommentText("");
      setReplyTo(null);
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

      {/* Area Scroll: Caption + Daftar Komentar & Balasan */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {post.caption && (
          <div className="mb-5 flex items-start gap-3 border-b border-neutral-100 pb-4">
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

        {threads.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-bold text-black">Belum ada komentar</p>
            <p className="mt-1 text-xs text-neutral-500">
              Mulai percakapan di postingan ini.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {threads.map(({ parent, replies }) => {
              const pUsername = parent.profiles?.username || "user";
              const isExpanded = !!expandedThreads[parent.id];

              return (
                <div key={parent.id}>
                  {/* Komentar Induk */}
                  <div className="flex items-start gap-3">
                    <PostAvatar
                      url={parent.profiles?.avatar_url}
                      alt={pUsername}
                    />
                    <div className="min-w-0 flex-1 text-sm leading-snug text-black">
                      <p className="whitespace-pre-line break-words">
                        <span className="mr-1.5 font-bold">{pUsername}</span>
                        {renderCommentWithMentions(parent.content)}
                      </p>
                      <div className="mt-1.5 flex items-center gap-4 text-xs text-neutral-400">
                        <span>{formatShortTime(parent.created_at)}</span>
                        <button
                          type="button"
                          onClick={() => handleReply(pUsername, parent.id)}
                          className="font-semibold text-neutral-500 transition hover:text-black"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Bagian Balasan Berjenjang (Ala Instagram) */}
                  {replies.length > 0 && (
                    <div className="mt-2.5 pl-11">
                      <button
                        type="button"
                        onClick={() => toggleThread(parent.id)}
                        className="flex items-center gap-3 text-xs font-semibold text-neutral-500 transition hover:text-black"
                      >
                        <span className="h-[1px] w-7 bg-neutral-300" />
                        <span>
                          {isExpanded
                            ? "Hide all replies"
                            : `View all ${replies.length} ${
                                replies.length === 1 ? "reply" : "replies"
                              }`}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="mt-3 flex flex-col gap-3.5 pl-2">
                          {replies.map((reply) => {
                            const rUsername = reply.profiles?.username || "user";
                            return (
                              <div
                                key={reply.id}
                                className="flex items-start gap-3"
                              >
                                <div className="shrink-0">
                                  <PostAvatar
                                    url={reply.profiles?.avatar_url}
                                    alt={rUsername}
                                  />
                                </div>
                                <div className="min-w-0 flex-1 text-sm leading-snug text-black">
                                  <p className="whitespace-pre-line break-words">
                                    <span className="mr-1.5 font-bold">
                                      {rUsername}
                                    </span>
                                    {renderCommentWithMentions(reply.content)}
                                  </p>
                                  <div className="mt-1.5 flex items-center gap-4 text-xs text-neutral-400">
                                    <span>
                                      {formatShortTime(reply.created_at)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleReply(rUsername, parent.id)
                                      }
                                      className="font-semibold text-neutral-500 transition hover:text-black"
                                    >
                                      Reply
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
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

        {/* Indikator Reply */}
        {replyTo && (
          <div className="flex items-center justify-between border-t border-neutral-100 bg-neutral-50 px-4 py-1.5 text-xs text-neutral-500">
            <span>
              Membalas{" "}
              <strong className="text-black">@{replyTo.username}</strong>
            </span>
            <button
              type="button"
              onClick={handleCancelReply}
              aria-label="Batal membalas"
              className="rounded-full p-0.5 text-neutral-500 hover:bg-neutral-200 hover:text-black"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <form
          onSubmit={handleSubmitComment}
          className="flex items-center gap-3 border-t border-neutral-100 px-4 py-3"
        >
          <input
            ref={inputRef}
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={
              replyTo ? `Balas @${replyTo.username}...` : "Tambahkan komentar..."
            }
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