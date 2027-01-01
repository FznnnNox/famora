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
        aria-label={`Komentar postingan dari ${username}`}
        onClick={() => {
          setMenuOpen(false);
          onClose();
        }}
        className="fixed inset-0 z-[70] flex items-center justify-center bg-white md:bg-black/75 md:p-6 md:backdrop-blur-xs"
      >
        {/* Tombol Close (Desktop) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail postingan"
          className="fixed right-4 top-4 z-[80] hidden rounded-full p-2 text-white/90 transition hover:bg-white/10 hover:text-white md:block"
        >
          <X className="h-6 w-6" strokeWidth={2} />
        </button>

        {/* Navigasi Prev/Next (Desktop) */}
        {hasPrev && !isEditing && !isConfirmDelete && !isShareOpen && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPrevPost();
            }}
            aria-label="Postingan sebelumnya"
            className="fixed left-4 top-1/2 z-[80] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105 hover:bg-neutral-100 md:flex"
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
            className="fixed right-4 top-1/2 z-[80] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-lg transition hover:scale-105 hover:bg-neutral-100 md:flex"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
          </button>
        )}

        {/* Container Utama: Full-screen Comments di Mobile, Split-screen di Desktop */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            if (menuOpen) setMenuOpen(false);
          }}
          className="flex h-dvh w-full flex-col overflow-hidden bg-white md:grid md:h-[90vh] md:max-h-[680px] md:max-w-[960px] md:grid-cols-[1.15fr_1fr] md:rounded-xl md:shadow-2xl"
        >
          {/* Header "Comments" khusus Mobile ala Instagram */}
          <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-3 py-3 md:hidden">
            <button
              type="button"
              onClick={onClose}
              aria-label="Kembali"
              className="rounded-full p-1 text-black active:bg-neutral-100"
            >
              <ChevronLeft className="h-6 w-6" strokeWidth={2} />
            </button>
            <h2 className="text-base font-bold text-black">Comments</h2>
            <div className="w-8" aria-hidden="true" />
          </div>

          {/* Media Viewer: hanya tampil di Desktop */}
          <div className="hidden min-h-0 md:block">
            <PostMediaViewer
              images={post.media_urls || []}
              currentSlide={currentSlide}
              caption={post.caption}
              username={username}
              heartBurst={heartBurst}
              onChangeSlide={setCurrentSlide}
              onDoubleTap={handleDoubleTap}
            />
          </div>

          {/* Panel Komentar: Full di Mobile, Kanan di Desktop */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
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