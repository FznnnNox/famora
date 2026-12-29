"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import ShareModal from "@/components/share/ShareModal";
import DeleteConfirmDialog from "./DeleteConfirmDialog";
import EditPostModal from "./EditPostModal";
import PostCommentsPane from "./PostCommentsPane";
import PostMediaViewer from "./PostMediaViewer";
import { PostDetailModalProps } from "./types";

export default function PostDetailModal({
  post,
  myId,
  isFollowing,
  hasPrev,
  hasNext,
  onPrevPost,
  onNextPost,
  onClose,
  onToggleLike,
  onToggleBookmark,
  onToggleFollow,
  onReportPost,
  onAddComment,
  onUpdatePost,
  onDeletePost,
}: PostDetailModalProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [heartBurst, setHeartBurst] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmDelete, setIsConfirmDelete] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  useEffect(() => {
    setCurrentSlide(0);
    setMenuOpen(false);
    setIsEditing(false);
    setIsConfirmDelete(false);
    setIsShareOpen(false);
  }, [post?.id, post?.caption, post?.media_urls]);

  useEffect(() => {
    if (!post) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditing || isConfirmDelete || isShareOpen) {
        if (e.key === "Escape") {
          setIsEditing(false);
          setIsConfirmDelete(false);
          setIsShareOpen(false);
        }
        return;
      }
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev) onPrevPost();
      if (e.key === "ArrowRight" && hasNext) onNextPost();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    post,
    hasPrev,
    hasNext,
    onPrevPost,
    onNextPost,
    onClose,
    isEditing,
    isConfirmDelete,
    isShareOpen,
  ]);

  if (!post) return null;

  const username = post.profiles?.username || "user";
  const isOwner = myId === post.user_id;
  const isLiked = myId ? post.likes.some((l) => l.user_id === myId) : false;
  const isBookmarked = myId
    ? post.bookmarks.some((b) => b.user_id === myId)
    : false;

  const handleDoubleTap = () => {
    onToggleLike(post, true);
    setHeartBurst(true);
    setTimeout(() => setHeartBurst(false), 700);
  };

  const handleSaveEdit = async (
    postId: string,
    newCaption: string,
    newMediaUrls: string[],
  ) => {
    if (!onUpdatePost) return false;
    const ok = await onUpdatePost(postId, newCaption, newMediaUrls);
    if (ok) {
      setCurrentSlide(0);
    }
    return ok;
  };

  const handleConfirmDelete = async () => {
    if (!onDeletePost) return false;
    const ok = await onDeletePost(post.id);
    if (ok) {
      setIsConfirmDelete(false);
      onClose();
    }
    return ok;
  };

  return (
    <>
      <div
        role="dialog"
        aria-label={`Postingan dari ${username}`}
        onClick={() => {
          setMenuOpen(false);
          onClose();
        }}
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs sm:px-16 sm:py-6"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail postingan"
          className="fixed right-4 top-4 z-[80] rounded-full p-2 text-white/90 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-6 w-6" strokeWidth={2} />
        </button>

        {hasPrev && !isEditing && !isConfirmDelete && !isShareOpen && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPrevPost();
            }}
            aria-label="Postingan sebelumnya"
            className="fixed left-4 top-1/2 z-[80] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105 hover:bg-neutral-100 sm:flex"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={2.2} />
          </button>
        )}

        {hasNext && !isEditing && !isConfirmDelete && !isShareOpen && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNextPost();
            }}
            aria-label="Postingan berikutnya"
            className="fixed right-4 top-1/2 z-[80] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105 hover:bg-neutral-100 sm:flex"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
          </button>
        )}

        <div
          onClick={(e) => {
            e.stopPropagation();
            if (menuOpen) setMenuOpen(false);
          }}
          className="flex h-[90vh] max-h-[680px] w-full max-w-[960px] flex-col overflow-hidden rounded-xl bg-white shadow-2xl md:grid md:grid-cols-[1.15fr_1fr]"
        >
          <PostMediaViewer
            images={post.media_urls || []}
            currentSlide={currentSlide}
            caption={post.caption}
            username={username}
            heartBurst={heartBurst}
            onChangeSlide={setCurrentSlide}
            onDoubleTap={handleDoubleTap}
          />

          <PostCommentsPane
            post={post}
            isOwner={isOwner}
            isFollowing={isFollowing}
            isLiked={isLiked}
            isBookmarked={isBookmarked}
            menuOpen={menuOpen}
            canEdit={!!onUpdatePost}
            canDelete={!!onDeletePost}
            onToggleMenu={() => setMenuOpen((prev) => !prev)}
            onOpenEdit={() => {
              setMenuOpen(false);
              setIsEditing(true);
            }}
            onOpenDelete={() => {
              setMenuOpen(false);
              setIsConfirmDelete(true);
            }}
            onToggleFollow={onToggleFollow}
            onToggleLike={onToggleLike}
            onToggleBookmark={onToggleBookmark}
            onReportPost={onReportPost}
            onAddComment={onAddComment}
            onShare={() => setIsShareOpen(true)}
          />
        </div>
      </div>

      {isEditing && onUpdatePost && (
        <EditPostModal
          post={post}
          myId={myId}
          initialSlide={currentSlide}
          onClose={() => setIsEditing(false)}
          onSave={handleSaveEdit}
        />
      )}

      {isConfirmDelete && onDeletePost && (
        <DeleteConfirmDialog
          onCancel={() => setIsConfirmDelete(false)}
          onConfirm={handleConfirmDelete}
        />
      )}

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        postId={post.id}
        caption={post.caption}
        authorUsername={post.profiles?.username}
        myId={myId}
      />
    </>
  );
}