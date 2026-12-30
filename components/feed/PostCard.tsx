// "use client";

// import { useState } from "react";
// import Link from "next/link";
// import {
//   Bookmark,
//   ChevronLeft,
//   ChevronRight,
//   Heart,
//   MessageCircle,
//   MoreHorizontal,
//   Send,
//   User,
// } from "lucide-react";
// import { FeedPost } from "@/components/post-detail/types";
// import { formatTimeAgo, isVideoUrl } from "./utils";

// interface PostCardProps {
//   post: FeedPost;
//   myId: string | null;
//   isFollowing: boolean;
//   isMenuOpen: boolean;
//   isReported: boolean;
//   onToggleMenu: (postId: string | null) => void;
//   onOpenDetail: (postId: string) => void;
//   onToggleFollow: (userId: string) => void;
//   onToggleLike: (post: FeedPost, forceLike?: boolean) => void;
//   onToggleBookmark: (post: FeedPost) => void;
//   onReportPost: (postId: string) => void;
//   onHidePost: (postId: string) => void;
//   onAddComment?: (postId: string, content: string) => Promise<boolean>;
//   onShare: () => void;
// }

// const CAPTION_PREVIEW_LIMIT = 90;

// export default function PostCard({
//   post,
//   myId,
//   isFollowing,
//   isMenuOpen,
//   isReported,
//   onToggleMenu,
//   onOpenDetail,
//   onToggleFollow,
//   onToggleLike,
//   onToggleBookmark,
//   onReportPost,
//   onHidePost,
//   onShare,
// }: PostCardProps) {
//   const [slideIndex, setSlideIndex] = useState(0);
//   const [isExpanded, setIsExpanded] = useState(false);
//   const [showHeartBurst, setShowHeartBurst] = useState(false);

//   const [translatedText, setTranslatedText] = useState<string | null>(null);
//   const [showTranslation, setShowTranslation] = useState(false);
//   const [translating, setTranslating] = useState(false);

//   const author = post.profiles;
//   const username = author?.username || "user";
//   const images = post.media_urls || [];
//   const currentUrl = images[slideIndex] || "";
//   const isVideo = isVideoUrl(currentUrl);
//   const isLiked = myId ? post.likes.some((l) => l.user_id === myId) : false;
//   const isBookmarked = myId
//     ? post.bookmarks.some((b) => b.user_id === myId)
//     : false;
//   const isOwner = myId === post.user_id;
//   const rawCaption = post.caption || "";
//   const displayCaption =
//     showTranslation && translatedText ? translatedText : rawCaption;
//   const isLongCaption =
//     displayCaption.length > CAPTION_PREVIEW_LIMIT ||
//     displayCaption.split("\n").length > 3;
//   const commentCount = post.comments?.length || 0;

//   const truncatedCaption = (() => {
//     if (!isLongCaption || isExpanded) return displayCaption;
//     const sliced = displayCaption.slice(0, CAPTION_PREVIEW_LIMIT).trimEnd();
//     return `${sliced} ...`;
//   })();

//   const changeSlide = (delta: number) => {
//     setSlideIndex((prev) => (prev + delta + images.length) % images.length);
//   };

//   const handleDoubleTap = () => {
//     onToggleLike(post, true);
//     setShowHeartBurst(true);
//     setTimeout(() => setShowHeartBurst(false), 700);
//   };

//   const handleToggleTranslation = async () => {
//     if (showTranslation) {
//       setShowTranslation(false);
//       return;
//     }

//     if (translatedText) {
//       setShowTranslation(true);
//       return;
//     }

//     if (!rawCaption.trim() || translating) return;

//     setTranslating(true);
//     try {
//       const res = await fetch("/api/translate", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ text: rawCaption, target: "en" }),
//       });

//       if (res.ok) {
//         const data = await res.json();
//         if (data?.translated) {
//           setTranslatedText(data.translated);
//           setShowTranslation(true);
//         }
//       }
//     } catch (err) {
//       console.error("Gagal menerjemahkan:", err);
//     } finally {
//       setTranslating(false);
//     }
//   };

//   return (
//     <article className="border-b border-neutral-100 pb-6">
//       {/* Header Postingan */}
//       <div className="flex items-center justify-between py-3">
//         <div className="flex items-center gap-3">
//           <Link href={`/profile/${username}`}>
//             {author?.avatar_url ? (
//               <img
//                 src={author.avatar_url}
//                 alt={username}
//                 className="h-9 w-9 rounded-full object-cover"
//               />
//             ) : (
//               <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-white">
//                 <User className="h-5 w-5" />
//               </div>
//             )}
//           </Link>
//           <div className="flex items-center gap-1.5 text-sm">
//             <Link
//               href={`/profile/${username}`}
//               className="font-bold text-black hover:underline"
//             >
//               {username}
//             </Link>
//             <span className="text-neutral-400">•</span>
//             <span className="text-neutral-500">
//               {formatTimeAgo(post.created_at)}
//             </span>
//           </div>
//         </div>

//         {/* Kanan: Tombol Follow + Dropdown Titik Tiga (...) */}
//         <div className="relative flex items-center gap-2">
//           {myId && !isOwner && (
//             <button
//               type="button"
//               onClick={() => onToggleFollow(post.user_id)}
//               className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
//                 isFollowing
//                   ? "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
//                   : "bg-black text-white hover:bg-neutral-800"
//               }`}
//             >
//               {isFollowing ? "Mengikuti" : "Follow"}
//             </button>
//           )}

//           <button
//             type="button"
//             onClick={(e) => {
//               e.stopPropagation();
//               onToggleMenu(isMenuOpen ? null : post.id);
//             }}
//             aria-label="Opsi postingan"
//             className="rounded-full p-1.5 text-black transition hover:bg-neutral-100"
//           >
//             <MoreHorizontal className="h-5 w-5" />
//           </button>

//           {isMenuOpen && (
//             <div
//               onClick={(e) => e.stopPropagation()}
//               className="absolute right-0 top-full z-30 mt-2 w-56 overflow-hidden rounded-2xl border border-neutral-100 bg-white py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.12)]"
//             >
//               {!isOwner && (
//                 <>
//                   <button
//                     type="button"
//                     onClick={() => {
//                       onToggleMenu(null);
//                       onReportPost(post.id);
//                     }}
//                     className="flex w-full items-center px-4 py-2.5 text-left text-sm font-semibold text-red-500 transition hover:bg-neutral-50"
//                   >
//                     Report
//                   </button>
//                   <button
//                     type="button"
//                     onClick={() => {
//                       onToggleMenu(null);
//                       onHidePost(post.id);
//                     }}
//                     className="flex w-full items-center px-4 py-2.5 text-left text-sm text-black transition hover:bg-neutral-50"
//                   >
//                     Not interested
//                   </button>
//                 </>
//               )}

//               <Link
//                 href={`/profile/${username}`}
//                 onClick={() => onToggleMenu(null)}
//                 className="flex w-full items-center px-4 py-2.5 text-left text-sm text-black transition hover:bg-neutral-50"
//               >
//                 About this account
//               </Link>

//               <button
//                 type="button"
//                 onClick={() => {
//                   onToggleMenu(null);
//                   onOpenDetail(post.id);
//                 }}
//                 className="flex w-full items-center px-4 py-2.5 text-left text-sm text-black transition hover:bg-neutral-50"
//               >
//                 Go to post
//               </button>
//             </div>
//           )}
//         </div>
//       </div>

//       {/* Notifikasi Laporan Terkirim */}
//       {isReported && (
//         <div className="mb-3 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-600">
//           Postingan berhasil dilaporkan.
//         </div>
//       )}

//       {/* Media Carousel (Foto & Video Reels) */}
//       {images.length > 0 && (
//         <div
//           onClick={() => onOpenDetail(post.id)}
//           onDoubleClick={(e) => {
//             e.stopPropagation();
//             handleDoubleTap();
//           }}
//           className={`relative w-full cursor-pointer overflow-hidden rounded-2xl ${
//             isVideo
//               ? "aspect-[9/16] max-h-[680px] bg-black"
//               : "aspect-[4/5] bg-neutral-100"
//           }`}
//         >
//           {isVideo ? (
//             <video
//               src={currentUrl}
//               controls
//               playsInline
//               loop
//               muted
//               preload="metadata"
//               onClick={(e) => e.stopPropagation()}
//               className="h-full w-full bg-black object-cover"
//             />
//           ) : (
//             <img
//               src={currentUrl}
//               alt={rawCaption || `Postingan dari ${username}`}
//               className="h-full w-full object-cover"
//             />
//           )}

//           {images.length > 1 && (
//             <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
//               {slideIndex + 1}/{images.length}
//             </span>
//           )}

//           {images.length > 1 && (
//             <>
//               <button
//                 type="button"
//                 onClick={(e) => {
//                   e.stopPropagation();
//                   changeSlide(-1);
//                 }}
//                 aria-label="Media sebelumnya"
//                 className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-black shadow hover:bg-white"
//               >
//                 <ChevronLeft className="h-5 w-5" />
//               </button>
//               <button
//                 type="button"
//                 onClick={(e) => {
//                   e.stopPropagation();
//                   changeSlide(1);
//                 }}
//                 aria-label="Media berikutnya"
//                 className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-black shadow hover:bg-white"
//               >
//                 <ChevronRight className="h-5 w-5" />
//               </button>
//             </>
//           )}

//           {showHeartBurst && (
//             <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
//               <Heart className="h-24 w-24 animate-ping fill-white text-white opacity-90" />
//             </div>
//           )}

//           {images.length > 1 && (
//             <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
//               {images.map((_, idx) => (
//                 <button
//                   key={idx}
//                   type="button"
//                   onClick={(e) => {
//                     e.stopPropagation();
//                     setSlideIndex(idx);
//                   }}
//                   aria-label={`Slide ${idx + 1}`}
//                   className={`h-1.5 rounded-full transition-all ${
//                     idx === slideIndex ? "w-4 bg-white" : "w-1.5 bg-white/60"
//                   }`}
//                 />
//               ))}
//             </div>
//           )}
//         </div>
//       )}

//       {/* Tombol Aksi + Jumlah Suka & Komentar */}
//       <div className="mt-3 flex items-center justify-between">
//         <div className="flex items-center gap-4">
//           <button
//             type="button"
//             onClick={() => onToggleLike(post)}
//             aria-label="Suka"
//             className="flex items-center gap-1.5 transition-transform active:scale-110"
//           >
//             <Heart
//               className={`h-6 w-6 ${
//                 isLiked ? "fill-red-600 text-red-600" : "text-black"
//               }`}
//               strokeWidth={1.8}
//             />
//             {post.likes.length > 0 && (
//               <span className="text-sm font-semibold text-black">
//                 {post.likes.length.toLocaleString("id-ID")}
//               </span>
//             )}
//           </button>

//           <button
//             type="button"
//             onClick={() => onOpenDetail(post.id)}
//             aria-label="Komentar"
//             className="flex items-center gap-1.5 hover:opacity-70"
//           >
//             <MessageCircle className="h-6 w-6" strokeWidth={1.8} />
//             {commentCount > 0 && (
//               <span className="text-sm font-semibold text-black">
//                 {commentCount.toLocaleString("id-ID")}
//               </span>
//             )}
//           </button>

//           <button
//             type="button"
//             onClick={onShare}
//             aria-label="Bagikan"
//             className="hover:opacity-70"
//           >
//             <Send className="h-5 w-5" strokeWidth={1.8} />
//           </button>
//         </div>

//         <button
//           type="button"
//           onClick={() => onToggleBookmark(post)}
//           aria-label="Simpan"
//           className="transition-transform active:scale-125"
//         >
//           <Bookmark
//             className={`h-6 w-6 ${
//               isBookmarked ? "fill-black text-black" : "text-black"
//             }`}
//             strokeWidth={1.8}
//           />
//         </button>
//       </div>

//       {/* Caption + more + See translation */}
//       {rawCaption && (
//         <div className="mt-2.5 text-sm leading-snug text-black">
//           <div className="whitespace-pre-line">
//             <Link
//               href={`/profile/${username}`}
//               className="mr-1.5 font-bold hover:underline"
//             >
//               {username}
//             </Link>
//             <span>{truncatedCaption}</span>
//             {isLongCaption && (
//               <button
//                 type="button"
//                 onClick={() => setIsExpanded((prev) => !prev)}
//                 className="ml-1 font-normal text-neutral-500 hover:text-black"
//               >
//                 {isExpanded ? "less" : "more"}
//               </button>
//             )}
//           </div>

//           <button
//             type="button"
//             onClick={handleToggleTranslation}
//             disabled={translating}
//             className="mt-1.5 block text-xs font-semibold text-black hover:opacity-70 disabled:opacity-50"
//           >
//             {translating
//               ? "Translating..."
//               : showTranslation
//                 ? "See original"
//                 : "See translation"}
//           </button>
//         </div>
//       )}
//     </article>
//   );
// }
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Send,
  User,
} from "lucide-react";
import { FeedPost } from "@/components/post-detail/types";
import { formatTimeAgo, isVideoUrl } from "./utils";

interface PostCardProps {
  post: FeedPost;
  myId: string | null;
  isFollowing: boolean;
  isMenuOpen: boolean;
  isReported: boolean;
  onToggleMenu: (postId: string | null) => void;
  onOpenDetail: (postId: string) => void;
  onToggleFollow: (userId: string) => void;
  onToggleLike: (post: FeedPost, forceLike?: boolean) => void;
  onToggleBookmark: (post: FeedPost) => void;
  onReportPost: (postId: string) => void;
  onHidePost: (postId: string) => void;
  onAddComment?: (postId: string, content: string) => Promise<boolean>;
  onShare: () => void;
}

const CAPTION_PREVIEW_LIMIT = 90;

export default function PostCard({
  post,
  myId,
  isFollowing,
  isMenuOpen,
  isReported,
  onToggleMenu,
  onOpenDetail,
  onToggleFollow,
  onToggleLike,
  onToggleBookmark,
  onReportPost,
  onHidePost,
  onShare,
}: PostCardProps) {
  const [isLandscape, setIsLandscape] = useState(false);

  const [slideIndex, setSlideIndex] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);

  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [translating, setTranslating] = useState(false);

  const author = post.profiles;
  const username = author?.username || "user";
  const images = post.media_urls || [];
  const currentUrl = images[slideIndex] || "";
  const isVideo = isVideoUrl(currentUrl);
  const isLiked = myId ? post.likes.some((l) => l.user_id === myId) : false;
  const isBookmarked = myId
    ? post.bookmarks.some((b) => b.user_id === myId)
    : false;
  const isOwner = myId === post.user_id;
  const rawCaption = post.caption || "";
  const displayCaption =
    showTranslation && translatedText ? translatedText : rawCaption;
  const isLongCaption =
    displayCaption.length > CAPTION_PREVIEW_LIMIT ||
    displayCaption.split("\n").length > 3;
  const commentCount = post.comments?.length || 0;

  const truncatedCaption = (() => {
    if (!isLongCaption || isExpanded) return displayCaption;
    const sliced = displayCaption.slice(0, CAPTION_PREVIEW_LIMIT).trimEnd();
    return `${sliced} ...`;
  })();

  const changeSlide = (delta: number) => {
    setSlideIndex((prev) => (prev + delta + images.length) % images.length);
  };

  const handleDoubleTap = () => {
    onToggleLike(post, true);
    setShowHeartBurst(true);
    setTimeout(() => setShowHeartBurst(false), 700);
  };

  const handleToggleTranslation = async () => {
    if (showTranslation) {
      setShowTranslation(false);
      return;
    }

    if (translatedText) {
      setShowTranslation(true);
      return;
    }

    if (!rawCaption.trim() || translating) return;

    setTranslating(true);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: rawCaption, target: "en" }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.translated) {
          setTranslatedText(data.translated);
          setShowTranslation(true);
        }
      }
    } catch (err) {
      console.error("Gagal menerjemahkan:", err);
    } finally {
      setTranslating(false);
    }
  };

  return (
    <article className="mx-auto w-full max-w-[470px] border-b border-neutral-100 pb-5">
      {/* Header Postingan */}
      <div className="flex items-center justify-between py-2.5">
        <div className="flex items-center gap-3">
          <Link href={`/profile/${username}`}>
            {author?.avatar_url ? (
              <img
                src={author.avatar_url}
                alt={username}
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-white">
                <User className="h-4 w-4" />
              </div>
            )}
          </Link>
          <div className="flex items-center gap-1.5 text-sm">
            <Link
              href={`/profile/${username}`}
              className="font-bold text-black hover:underline"
            >
              {username}
            </Link>
            <span className="text-neutral-400">•</span>
            <span className="text-neutral-500">
              {formatTimeAgo(post.created_at)}
            </span>
          </div>
        </div>

        {/* Kanan: Tombol Follow + Dropdown Titik Tiga (...) */}
        <div className="relative flex items-center gap-2">
          {myId && !isOwner && (
            <button
              type="button"
              onClick={() => onToggleFollow(post.user_id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                isFollowing
                  ? "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                  : "bg-black text-white hover:bg-neutral-800"
              }`}
            >
              {isFollowing ? "Mengikuti" : "Follow"}
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMenu(isMenuOpen ? null : post.id);
            }}
            aria-label="Opsi postingan"
            className="rounded-full p-1.5 text-black transition hover:bg-neutral-100"
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>

          {isMenuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-full z-30 mt-2 w-56 overflow-hidden rounded-2xl border border-neutral-100 bg-white py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.12)]"
            >
              {!isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMenu(null);
                      onReportPost(post.id);
                    }}
                    className="flex w-full items-center px-4 py-2.5 text-left text-sm font-semibold text-red-500 transition hover:bg-neutral-50"
                  >
                    Report
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMenu(null);
                      onHidePost(post.id);
                    }}
                    className="flex w-full items-center px-4 py-2.5 text-left text-sm text-black transition hover:bg-neutral-50"
                  >
                    Not interested
                  </button>
                </>
              )}

              <Link
                href={`/profile/${username}`}
                onClick={() => onToggleMenu(null)}
                className="flex w-full items-center px-4 py-2.5 text-left text-sm text-black transition hover:bg-neutral-50"
              >
                About this account
              </Link>

              <button
                type="button"
                onClick={() => {
                  onToggleMenu(null);
                  onOpenDetail(post.id);
                }}
                className="flex w-full items-center px-4 py-2.5 text-left text-sm text-black transition hover:bg-neutral-50"
              >
                Go to post
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Notifikasi Laporan Terkirim */}
      {isReported && (
        <div className="mb-3 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-600">
          Postingan berhasil dilaporkan.
        </div>
      )}

      {/* Media Carousel (Ukuran Proporsional Ala Instagram: 470x585) */}
      {images.length > 0 && (
        <div
          onClick={() => onOpenDetail(post.id)}
          onDoubleClick={(e) => {
            e.stopPropagation();
            handleDoubleTap();
          }}
          className={`relative w-full cursor-pointer overflow-hidden rounded-lg border border-neutral-200 ${
            isVideo
              ? "aspect-[4/5] max-h-[585px] bg-black"
              : isLandscape
                ? "max-h-[585px] bg-neutral-100"
                : "aspect-[4/5] max-h-[585px] bg-neutral-100"
          }`}
        >
          {isVideo ? (
            <video
              src={currentUrl}
              controls
              playsInline
              loop
              muted
              preload="metadata"
              onClick={(e) => e.stopPropagation()}
              className="h-full w-full bg-black object-cover"
            />
          ) : (
            <img
              src={currentUrl}
              alt={rawCaption || `Postingan dari ${username}`}
              onLoad={(e) => {
                const img = e.currentTarget;
                setIsLandscape(img.naturalWidth > img.naturalHeight);
              }}
              className={
                isLandscape
                  ? "h-auto w-full object-cover"
                  : "h-full w-full object-cover"
              }
            />
          )}

          {images.length > 1 && (
            <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
              {slideIndex + 1}/{images.length}
            </span>
          )}

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  changeSlide(-1);
                }}
                aria-label="Media sebelumnya"
                className="absolute left-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  changeSlide(1);
                }}
                aria-label="Media berikutnya"
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}

          {showHeartBurst && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <Heart className="h-24 w-24 animate-ping fill-white text-white opacity-90" />
            </div>
          )}

          {images.length > 1 && (
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSlideIndex(idx);
                  }}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === slideIndex ? "w-4 bg-white" : "w-1.5 bg-white/60"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tombol Aksi + Jumlah Suka & Komentar */}
      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onToggleLike(post)}
            aria-label="Suka"
            className="flex items-center gap-1.5 transition-transform active:scale-110"
          >
            <Heart
              className={`h-6 w-6 ${
                isLiked ? "fill-red-600 text-red-600" : "text-black"
              }`}
              strokeWidth={1.8}
            />
            {post.likes.length > 0 && (
              <span className="text-sm font-semibold text-black">
                {post.likes.length.toLocaleString("id-ID")}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenDetail(post.id)}
            aria-label="Komentar"
            className="flex items-center gap-1.5 hover:opacity-70"
          >
            <MessageCircle className="h-6 w-6" strokeWidth={1.8} />
            {commentCount > 0 && (
              <span className="text-sm font-semibold text-black">
                {commentCount.toLocaleString("id-ID")}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onShare}
            aria-label="Bagikan"
            className="hover:opacity-70"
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

      {/* Caption + more + See translation */}
      {rawCaption && (
        <div className="mt-2.5 text-sm leading-snug text-black">
          <div className="whitespace-pre-line">
            <Link
              href={`/profile/${username}`}
              className="mr-1.5 font-bold hover:underline"
            >
              {username}
            </Link>
            <span>{truncatedCaption}</span>
            {isLongCaption && (
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="ml-1 font-normal text-neutral-500 hover:text-black"
              >
                {isExpanded ? "less" : "more"}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleTranslation}
            disabled={translating}
            className="mt-1.5 block text-xs font-semibold text-black hover:opacity-70 disabled:opacity-50"
          >
            {translating
              ? "Translating..."
              : showTranslation
                ? "See original"
                : "See translation"}
          </button>
        </div>
      )}
    </article>
  );
}