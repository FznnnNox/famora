// "use client";

// import { useEffect, useRef, useState } from "react";
// import {
//   ChevronLeft,
//   ChevronRight,
//   ImagePlus,
//   Loader2,
//   MapPin,
//   Trash2,
//   Upload,
//   User,
//   UserPlus,
// } from "lucide-react";

// import { createClient } from "@/lib/supabase/client";

// interface CreatePostModalProps {
//   isOpen: boolean;
//   onClose: () => void;
// }

// interface MediaItem {
//   url: string;
//   file: File;
//   isVideo: boolean;
// }

// interface CurrentProfile {
//   id: string;
//   username: string;
//   avatar_url: string | null;
// }

// const MAX_CAPTION_LENGTH = 2200;
// const MAX_VIDEO_SIZE_MB = 50;
// const MAX_IMAGE_SIZE_MB = 10;

// export default function CreatePostModal({
//   isOpen,
//   onClose,
// }: CreatePostModalProps) {
//   const addInputRef = useRef<HTMLInputElement>(null);
//   const replaceInputRef = useRef<HTMLInputElement>(null);

//   const [profile, setProfile] = useState<CurrentProfile | null>(null);
//   const [media, setMedia] = useState<MediaItem[]>([]);
//   const [currentSlide, setCurrentSlide] = useState(0);

//   const [caption, setCaption] = useState("");
//   const [location, setLocation] = useState("");
//   const [collaborators, setCollaborators] = useState("");
//   const [aiLabel, setAiLabel] = useState(false);

//   const [submitting, setSubmitting] = useState(false);
//   const [errorMsg, setErrorMsg] = useState<string | null>(null);

//   // Ambil profil user aktif saat modal dibuka
//   useEffect(() => {
//     if (!isOpen) return;

//     const prevOverflow = document.body.style.overflow;
//     document.body.style.overflow = "hidden";

//     const loadProfile = async () => {
//       const supabase = createClient();
//       const {
//         data: { user },
//       } = await supabase.auth.getUser();

//       if (!user) return;

//       const { data } = await supabase
//         .from("profiles")
//         .select("id, username, avatar_url")
//         .eq("id", user.id)
//         .maybeSingle();

//       setProfile({
//         id: user.id,
//         username: data?.username || user.email?.split("@")[0] || "user",
//         avatar_url: data?.avatar_url || null,
//       });
//     };

//     loadProfile();

//     const handleKeyDown = (e: KeyboardEvent) => {
//       if (e.key === "Escape" && !submitting) handleClose();
//     };
//     window.addEventListener("keydown", handleKeyDown);

//     return () => {
//       document.body.style.overflow = prevOverflow;
//       window.removeEventListener("keydown", handleKeyDown);
//     };
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [isOpen, submitting]);

//   if (!isOpen) return null;

//   const resetForm = () => {
//     media.forEach((item) => URL.revokeObjectURL(item.url));
//     setMedia([]);
//     setCurrentSlide(0);
//     setCaption("");
//     setLocation("");
//     setCollaborators("");
//     setAiLabel(false);
//     setErrorMsg(null);
//   };

//   const handleClose = () => {
//     if (submitting) return;
//     resetForm();
//     onClose();
//   };

//   const validateFile = (file: File): string | null => {
//     const isVideo = file.type.startsWith("video/");
//     const maxBytes = (isVideo ? MAX_VIDEO_SIZE_MB : MAX_IMAGE_SIZE_MB) * 1024 * 1024;
//     if (file.size > maxBytes) {
//       return isVideo
//         ? `Ukuran video "${file.name}" melebihi ${MAX_VIDEO_SIZE_MB} MB.`
//         : `Ukuran foto "${file.name}" melebihi ${MAX_IMAGE_SIZE_MB} MB.`;
//     }
//     return null;
//   };

//   const handleAddFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const files = Array.from(e.target.files || []);
//     if (files.length === 0) return;

//     const validItems: MediaItem[] = [];
//     for (const file of files) {
//       const validationError = validateFile(file);
//       if (validationError) {
//         setErrorMsg(validationError);
//         e.target.value = "";
//         return;
//       }
//       validItems.push({
//         url: URL.createObjectURL(file),
//         file,
//         isVideo: file.type.startsWith("video/"),
//       });
//     }

//     setMedia((prev) => {
//       const updated = [...prev, ...validItems];
//       setCurrentSlide(updated.length - 1);
//       return updated;
//     });
//     setErrorMsg(null);
//     e.target.value = "";
//   };

//   const handleReplaceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (!file) return;

//     const validationError = validateFile(file);
//     if (validationError) {
//       setErrorMsg(validationError);
//       e.target.value = "";
//       return;
//     }

//     const newUrl = URL.createObjectURL(file);
//     const isVideo = file.type.startsWith("video/");
//     setMedia((prev) =>
//       prev.map((item, idx) => {
//         if (idx !== currentSlide) return item;
//         URL.revokeObjectURL(item.url);
//         return { url: newUrl, file, isVideo };
//       })
//     );
//     setErrorMsg(null);
//     e.target.value = "";
//   };

//   const handleRemoveCurrent = () => {
//     setMedia((prev) => {
//       const target = prev[currentSlide];
//       if (target) URL.revokeObjectURL(target.url);
//       const next = prev.filter((_, idx) => idx !== currentSlide);
//       setCurrentSlide((curr) =>
//         next.length === 0 ? 0 : curr >= next.length ? next.length - 1 : curr
//       );
//       return next;
//     });
//   };

//   const handleSubmit = async () => {
//     if (submitting || media.length === 0) return;
//     setSubmitting(true);
//     setErrorMsg(null);

//     try {
//       const supabase = createClient();
//       const {
//         data: { user },
//       } = await supabase.auth.getUser();

//       if (!user) {
//         setErrorMsg("Sesi login tidak ditemukan. Silakan login ulang.");
//         setSubmitting(false);
//         return;
//       }

//       // Upload semua file (foto/video) ke Supabase Storage bucket "posts"
//       const uploadedUrls: string[] = [];

//       for (const item of media) {
//         const defaultExt = item.isVideo ? "mp4" : "jpg";
//         const ext = item.file.name.split(".").pop()?.toLowerCase() || defaultExt;
//         const filePath = `${user.id}/${Date.now()}-${Math.random()
//           .toString(36)
//           .slice(2)}.${ext}`;

//         const { error: uploadError } = await supabase.storage
//           .from("posts")
//           .upload(filePath, item.file, {
//             upsert: false,
//             contentType: item.file.type || (item.isVideo ? "video/mp4" : "image/jpeg"),
//           });

//         if (uploadError) {
//           setErrorMsg(
//             `Gagal upload ${item.isVideo ? "video" : "gambar"}: ${uploadError.message}`
//           );
//           setSubmitting(false);
//           return;
//         }

//         const { data: publicData } = supabase.storage
//           .from("posts")
//           .getPublicUrl(filePath);

//         uploadedUrls.push(publicData.publicUrl);
//       }

//       // Simpan postingan ke tabel posts
//       // Jika sudah menambahkan kolom `media_type`, aktifkan baris di bawah
//       const { error: insertError } = await supabase.from("posts").insert({
//         user_id: user.id,
//         caption: caption.trim() || null,
//         media_urls: uploadedUrls,
//         // media_type: media.some((m) => m.isVideo) ? "reel" : "image",
//       });

//       if (insertError) {
//         setErrorMsg(`Gagal menyimpan postingan: ${insertError.message}`);
//         setSubmitting(false);
//         return;
//       }

//       window.dispatchEvent(new Event("famora:post-created"));
//       resetForm();
//       onClose();
//     } catch (err) {
//       setErrorMsg(
//         err instanceof Error ? err.message : "Terjadi kesalahan saat posting."
//       );
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   const renderAvatar = () => {
//     if (profile?.avatar_url) {
//       return (
//         <img
//           src={profile.avatar_url}
//           alt={profile.username}
//           className="h-8 w-8 shrink-0 rounded-full border border-neutral-200 object-cover"
//         />
//       );
//     }
//     return (
//       <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-neutral-500">
//         <User className="mt-1 h-6 w-6 fill-neutral-500 stroke-none" />
//       </div>
//     );
//   };

//   const currentItem = media[currentSlide];

//   return (
//     <div
//       role="dialog"
//       aria-label="Buat postingan baru"
//       onClick={handleClose}
//       className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
//     >
//       {/* Container Split-Screen */}
//       <div
//         onClick={(e) => e.stopPropagation()}
//         className="flex h-[88vh] max-h-[600px] w-full max-w-[880px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
//       >
//         {/* Hidden File Inputs */}
//         <input
//           ref={addInputRef}
//           type="file"
//           accept="image/*,video/mp4,video/webm,video/quicktime"
//           multiple
//           onClick={(e) => e.stopPropagation()}
//           onChange={handleAddFiles}
//           className="hidden"
//         />
//         <input
//           ref={replaceInputRef}
//           type="file"
//           accept="image/*,video/mp4,video/webm,video/quicktime"
//           onClick={(e) => e.stopPropagation()}
//           onChange={handleReplaceFile}
//           className="hidden"
//         />

//         {/* Top Bar: Batal | Buat postingan baru | Bagikan */}
//         <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-3">
//           <button
//             type="button"
//             disabled={submitting}
//             onClick={handleClose}
//             className="text-sm font-medium text-neutral-700 transition hover:text-black disabled:opacity-50"
//           >
//             Batal
//           </button>
//           <h2 className="text-sm font-bold text-black">
//             {media.some((m) => m.isVideo) ? "Buat Reel baru" : "Buat postingan baru"}
//           </h2>
//           <button
//             type="button"
//             disabled={submitting || media.length === 0}
//             onClick={handleSubmit}
//             className="flex items-center gap-1.5 text-sm font-bold text-red-600 transition hover:text-red-700 disabled:opacity-40"
//           >
//             {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
//             Bagikan
//           </button>
//         </div>

//         {/* Error Banner */}
//         {errorMsg && (
//           <div className="shrink-0 border-b border-red-200 bg-red-50 px-5 py-2 text-xs font-medium text-red-600">
//             {errorMsg}
//           </div>
//         )}

//         {/* Split-Screen Body */}
//         <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[1.25fr_1fr]">
//           {/* Kiri: Preview Media atau Dropzone */}
//           <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-black md:h-full md:aspect-auto">
//             {media.length === 0 ? (
//               <div className="flex h-full w-full flex-col items-center justify-center bg-neutral-50 p-6 text-center">
//                 <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-neutral-200 text-black">
//                   <Upload className="h-6 w-6" strokeWidth={1.8} />
//                 </div>
//                 <p className="text-sm font-bold text-black">
//                   Pilih foto atau video untuk dibagikan
//                 </p>
//                 <p className="mt-1 text-xs text-neutral-500">
//                   Mendukung foto (maks. {MAX_IMAGE_SIZE_MB} MB) dan video Reels
//                   MP4/WebM/MOV (maks. {MAX_VIDEO_SIZE_MB} MB).
//                 </p>
//                 <button
//                   type="button"
//                   onClick={() => addInputRef.current?.click()}
//                   className="mt-4 rounded-lg bg-black px-5 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
//                 >
//                   Pilih dari komputer
//                 </button>
//               </div>
//             ) : (
//               <>
//                 {currentItem.isVideo ? (
//                   <video
//                     src={currentItem.url}
//                     controls
//                     playsInline
//                     loop
//                     muted
//                     className="h-full w-full bg-black object-contain"
//                   />
//                 ) : (
//                   <img
//                     src={currentItem.url}
//                     alt="Pratinjau postingan"
//                     className="h-full w-full object-cover"
//                   />
//                 )}

//                 {/* Badge Video Reel */}
//                 {currentItem.isVideo && (
//                   <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">
//                     Reel
//                   </span>
//                 )}

//                 {/* Navigasi Slide */}
//                 {media.length > 1 && (
//                   <>
//                     <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
//                       {currentSlide + 1}/{media.length}
//                     </span>
//                     <button
//                       type="button"
//                       onClick={() =>
//                         setCurrentSlide(
//                           (prev) => (prev - 1 + media.length) % media.length
//                         )
//                       }
//                       aria-label="Media sebelumnya"
//                       className="absolute left-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
//                     >
//                       <ChevronLeft className="h-4 w-4" />
//                     </button>
//                     <button
//                       type="button"
//                       onClick={() =>
//                         setCurrentSlide((prev) => (prev + 1) % media.length)
//                       }
//                       aria-label="Media berikutnya"
//                       className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
//                     >
//                       <ChevronRight className="h-4 w-4" />
//                     </button>
//                   </>
//                 )}

//                 {/* Pill Atas: Ganti Media */}
//                 <button
//                   type="button"
//                   onClick={() => replaceInputRef.current?.click()}
//                   className="absolute left-1/2 top-4 -translate-x-1/2 whitespace-nowrap rounded-lg bg-black/80 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-black"
//                 >
//                   {currentItem.isVideo
//                     ? "Klik untuk ganti video"
//                     : "Klik untuk ganti foto"}
//                 </button>

//                 {/* Kontrol Bawah: Tambah & Hapus Media */}
//                 <div className="absolute bottom-12 right-3 flex items-center gap-2">
//                   <button
//                     type="button"
//                     onClick={() => addInputRef.current?.click()}
//                     aria-label="Tambah media"
//                     className="flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white transition hover:bg-black"
//                   >
//                     <ImagePlus className="h-4 w-4" />
//                   </button>
//                   <button
//                     type="button"
//                     onClick={handleRemoveCurrent}
//                     aria-label="Hapus media ini"
//                     className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600/90 text-white transition hover:bg-red-700"
//                   >
//                     <Trash2 className="h-4 w-4" />
//                   </button>
//                 </div>
//               </>
//             )}
//           </div>

//           {/* Kanan: Panel Scrollable */}
//           <div className="flex min-h-0 flex-1 flex-col overflow-y-auto border-t border-neutral-200 bg-white md:border-l md:border-t-0">
//             {/* Header User */}
//             <div className="flex items-center gap-3 px-4 pt-4">
//               {renderAvatar()}
//               <span className="truncate text-sm font-bold text-black">
//                 {profile?.username || "Memuat..."}
//               </span>
//             </div>

//             {/* Textarea Caption + Counter */}
//             <div className="px-4 pb-3 pt-3">
//               <textarea
//                 value={caption}
//                 onChange={(e) =>
//                   setCaption(e.target.value.slice(0, MAX_CAPTION_LENGTH))
//                 }
//                 placeholder="Tulis keterangan..."
//                 rows={7}
//                 className="w-full resize-none bg-transparent text-sm leading-relaxed text-black placeholder:text-neutral-400 focus:outline-none"
//               />
//               <div className="flex items-center justify-end pt-2">
//                 <span className="text-xs text-neutral-400">
//                   {caption.length.toLocaleString("id-ID")}/
//                   {MAX_CAPTION_LENGTH.toLocaleString("id-ID")}
//                 </span>
//               </div>
//             </div>

//             {/* Add location */}
//             <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3">
//               <input
//                 type="text"
//                 value={location}
//                 onChange={(e) => setLocation(e.target.value)}
//                 placeholder="Add location"
//                 className="w-full bg-transparent text-sm text-black placeholder:text-neutral-500 focus:outline-none"
//               />
//               <MapPin
//                 className="ml-2 h-4 w-4 shrink-0 text-neutral-600"
//                 strokeWidth={1.8}
//               />
//             </div>

//             {/* Add collaborators */}
//             <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3">
//               <input
//                 type="text"
//                 value={collaborators}
//                 onChange={(e) => setCollaborators(e.target.value)}
//                 placeholder="Add collaborators"
//                 className="w-full bg-transparent text-sm text-black placeholder:text-neutral-500 focus:outline-none"
//               />
//               <UserPlus
//                 className="ml-2 h-4 w-4 shrink-0 text-neutral-600"
//                 strokeWidth={1.8}
//               />
//             </div>

//             {/* Add AI label */}
//             <div className="border-t border-neutral-200 px-4 py-3.5">
//               <div className="flex items-center justify-between">
//                 <span className="text-sm text-black">Add AI label</span>
//                 <button
//                   type="button"
//                   role="switch"
//                   aria-checked={aiLabel}
//                   onClick={() => setAiLabel((prev) => !prev)}
//                   className={`relative h-6 w-11 rounded-full transition-colors ${
//                     aiLabel ? "bg-red-600" : "bg-neutral-300"
//                   }`}
//                 >
//                   <span
//                     className={`block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
//                       aiLabel ? "translate-x-5" : "translate-x-0.5"
//                     }`}
//                   />
//                 </button>
//               </div>
//               <p className="mt-2 text-xs leading-relaxed text-neutral-500">
//                 Label ini diperlukan untuk foto atau video realistis yang dibuat
//                 dengan AI. Anggota keluarga akan melihatnya di postingan Anda.
//               </p>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  MapPin,
  Trash2,
  Upload,
  User,
  UserPlus,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { uploadFileWithProgress } from "@/lib/uploadWithProgress";
import { emitUploadProgress } from "@/components/UploadProgressBar";

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MediaItem {
  url: string;
  file: File;
  isVideo: boolean;
}

interface CurrentProfile {
  id: string;
  username: string;
  avatar_url: string | null;
}

const MAX_CAPTION_LENGTH = 2200;
const MAX_VIDEO_SIZE_MB = 50;
const MAX_IMAGE_SIZE_MB = 10;

export default function CreatePostModal({
  isOpen,
  onClose,
}: CreatePostModalProps) {
  const addInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<CurrentProfile | null>(null);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);

  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [collaborators, setCollaborators] = useState("");
  const [aiLabel, setAiLabel] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const loadProfile = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data } = await supabase
        .from("profiles")
        .select("id, username, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      setProfile({
        id: user.id,
        username: data?.username || user.email?.split("@")[0] || "user",
        avatar_url: data?.avatar_url || null,
      });
    };

    loadProfile();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) handleClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, submitting]);

  if (!isOpen) return null;

  const resetForm = () => {
    media.forEach((item) => URL.revokeObjectURL(item.url));
    setMedia([]);
    setCurrentSlide(0);
    setCaption("");
    setLocation("");
    setCollaborators("");
    setAiLabel(false);
    setErrorMsg(null);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const validateFile = (file: File): string | null => {
    const isVideo = file.type.startsWith("video/");
    const maxBytes =
      (isVideo ? MAX_VIDEO_SIZE_MB : MAX_IMAGE_SIZE_MB) * 1024 * 1024;
    if (file.size > maxBytes) {
      return isVideo
        ? `Ukuran video "${file.name}" melebihi ${MAX_VIDEO_SIZE_MB} MB.`
        : `Ukuran foto "${file.name}" melebihi ${MAX_IMAGE_SIZE_MB} MB.`;
    }
    return null;
  };

  const handleAddFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validItems: MediaItem[] = [];
    for (const file of files) {
      const validationError = validateFile(file);
      if (validationError) {
        setErrorMsg(validationError);
        e.target.value = "";
        return;
      }
      validItems.push({
        url: URL.createObjectURL(file),
        file,
        isVideo: file.type.startsWith("video/"),
      });
    }

    setMedia((prev) => {
      const updated = [...prev, ...validItems];
      setCurrentSlide(updated.length - 1);
      return updated;
    });
    setErrorMsg(null);
    e.target.value = "";
  };

  const handleReplaceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateFile(file);
    if (validationError) {
      setErrorMsg(validationError);
      e.target.value = "";
      return;
    }

    const newUrl = URL.createObjectURL(file);
    const isVideo = file.type.startsWith("video/");
    setMedia((prev) =>
      prev.map((item, idx) => {
        if (idx !== currentSlide) return item;
        URL.revokeObjectURL(item.url);
        return { url: newUrl, file, isVideo };
      })
    );
    setErrorMsg(null);
    e.target.value = "";
  };

  const handleRemoveCurrent = () => {
    setMedia((prev) => {
      const target = prev[currentSlide];
      if (target) URL.revokeObjectURL(target.url);
      const next = prev.filter((_, idx) => idx !== currentSlide);
      setCurrentSlide((curr) =>
        next.length === 0 ? 0 : curr >= next.length ? next.length - 1 : curr
      );
      return next;
    });
  };

  const handleSubmit = async () => {
    if (submitting || media.length === 0) return;
    setSubmitting(true);
    setErrorMsg(null);

    const itemsToUpload = media.map((item) => ({
      file: item.file,
      isVideo: item.isVideo,
    }));
    const captionToSave = caption.trim() || null;

    const firstItem = itemsToUpload[0];
    const thumbnailUrl = !firstItem.isVideo
      ? URL.createObjectURL(firstItem.file)
      : null;

    // Tutup modal langsung agar user bisa melihat progress bar di atas Feed
    resetForm();
    setSubmitting(false);
    onClose();

    emitUploadProgress({
      visible: true,
      progress: 0,
      status: "uploading",
      thumbnailUrl,
    });

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("Sesi login tidak ditemukan. Silakan login ulang.");
      }

      const uploadedUrls: string[] = [];
      const totalFiles = itemsToUpload.length;

      for (let i = 0; i < totalFiles; i++) {
        const item = itemsToUpload[i];
        const defaultExt = item.isVideo ? "mp4" : "jpg";
        const ext = item.file.name.split(".").pop()?.toLowerCase() || defaultExt;
        const filePath = `${user.id}/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}.${ext}`;

        const publicUrl = await uploadFileWithProgress({
          bucket: "posts",
          path: filePath,
          file: item.file,
          onProgress: (filePercent) => {
            const overall = Math.round(
              ((i + filePercent / 100) / totalFiles) * 100
            );
            emitUploadProgress({
              visible: true,
              progress: overall,
              status: "uploading",
              thumbnailUrl,
            });
          },
        });

        uploadedUrls.push(publicUrl);
      }

      emitUploadProgress({
        visible: true,
        progress: 100,
        status: "saving",
        thumbnailUrl,
      });

      const { error: insertError } = await supabase.from("posts").insert({
        user_id: user.id,
        caption: captionToSave,
        media_urls: uploadedUrls,
      });

      if (insertError) {
        throw new Error(`Gagal menyimpan postingan: ${insertError.message}`);
      }

      window.dispatchEvent(new Event("famora:post-created"));
      emitUploadProgress({
        visible: true,
        progress: 100,
        status: "done",
        thumbnailUrl,
      });

      setTimeout(() => {
        emitUploadProgress({
          visible: false,
          progress: 0,
          status: "uploading",
          thumbnailUrl: null,
        });
        if (thumbnailUrl) URL.revokeObjectURL(thumbnailUrl);
      }, 2000);
    } catch (err) {
      emitUploadProgress({
        visible: true,
        progress: 0,
        status: "error",
        thumbnailUrl,
        errorMessage:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat posting.",
      });

      setTimeout(() => {
        emitUploadProgress({
          visible: false,
          progress: 0,
          status: "uploading",
          thumbnailUrl: null,
        });
        if (thumbnailUrl) URL.revokeObjectURL(thumbnailUrl);
      }, 4500);
    }
  };

  const renderAvatar = () => {
    if (profile?.avatar_url) {
      return (
        <img
          src={profile.avatar_url}
          alt={profile.username}
          className="h-8 w-8 shrink-0 rounded-full border border-neutral-200 object-cover"
        />
      );
    }
    return (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-neutral-500">
        <User className="mt-1 h-6 w-6 fill-neutral-500 stroke-none" />
      </div>
    );
  };

  const currentItem = media[currentSlide];

  return (
    <div
      role="dialog"
      aria-label="Buat postingan baru"
      onClick={handleClose}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[88vh] max-h-[600px] w-full max-w-[880px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <input
          ref={addInputRef}
          type="file"
          accept="image/*,video/mp4,video/webm,video/quicktime"
          multiple
          onClick={(e) => e.stopPropagation()}
          onChange={handleAddFiles}
          className="hidden"
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/*,video/mp4,video/webm,video/quicktime"
          onClick={(e) => e.stopPropagation()}
          onChange={handleReplaceFile}
          className="hidden"
        />

        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-3">
          <button
            type="button"
            disabled={submitting}
            onClick={handleClose}
            className="text-sm font-medium text-neutral-700 transition hover:text-black disabled:opacity-50"
          >
            Batal
          </button>
          <h2 className="text-sm font-bold text-black">
            {media.some((m) => m.isVideo)
              ? "Buat Reel baru"
              : "Buat postingan baru"}
          </h2>
          <button
            type="button"
            disabled={submitting || media.length === 0}
            onClick={handleSubmit}
            className="flex items-center gap-1.5 text-sm font-bold text-red-600 transition hover:text-red-700 disabled:opacity-40"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Bagikan
          </button>
        </div>

        {errorMsg && (
          <div className="shrink-0 border-b border-red-200 bg-red-50 px-5 py-2 text-xs font-medium text-red-600">
            {errorMsg}
          </div>
        )}

        <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[1.25fr_1fr]">
          <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-black md:aspect-auto md:h-full">
            {media.length === 0 ? (
              <div className="flex h-full w-full flex-col items-center justify-center bg-neutral-50 p-6 text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-neutral-200 text-black">
                  <Upload className="h-6 w-6" strokeWidth={1.8} />
                </div>
                <p className="text-sm font-bold text-black">
                  Pilih foto atau video untuk dibagikan
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  Mendukung foto (maks. {MAX_IMAGE_SIZE_MB} MB) dan video Reels
                  MP4/WebM/MOV (maks. {MAX_VIDEO_SIZE_MB} MB).
                </p>
                <button
                  type="button"
                  onClick={() => addInputRef.current?.click()}
                  className="mt-4 rounded-lg bg-black px-5 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
                >
                  Pilih dari komputer
                </button>
              </div>
            ) : (
              <>
                {currentItem.isVideo ? (
                  <video
                    src={currentItem.url}
                    controls
                    playsInline
                    loop
                    muted
                    className="h-full w-full bg-black object-contain"
                  />
                ) : (
                  <img
                    src={currentItem.url}
                    alt="Pratinjau postingan"
                    className="h-full w-full object-cover"
                  />
                )}

                {currentItem.isVideo && (
                  <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">
                    Reel
                  </span>
                )}

                {media.length > 1 && (
                  <>
                    <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
                      {currentSlide + 1}/{media.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentSlide(
                          (prev) => (prev - 1 + media.length) % media.length
                        )
                      }
                      aria-label="Media sebelumnya"
                      className="absolute left-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentSlide((prev) => (prev + 1) % media.length)
                      }
                      aria-label="Media berikutnya"
                      className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => replaceInputRef.current?.click()}
                  className="absolute left-1/2 top-4 -translate-x-1/2 whitespace-nowrap rounded-lg bg-black/80 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-black"
                >
                  {currentItem.isVideo
                    ? "Klik untuk ganti video"
                    : "Klik untuk ganti foto"}
                </button>

                <div className="absolute bottom-12 right-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addInputRef.current?.click()}
                    aria-label="Tambah media"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white transition hover:bg-black"
                  >
                    <ImagePlus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveCurrent}
                    aria-label="Hapus media ini"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600/90 text-white transition hover:bg-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto border-t border-neutral-200 bg-white md:border-l md:border-t-0">
            <div className="flex items-center gap-3 px-4 pt-4">
              {renderAvatar()}
              <span className="truncate text-sm font-bold text-black">
                {profile?.username || "Memuat..."}
              </span>
            </div>

            <div className="px-4 pb-3 pt-3">
              <textarea
                value={caption}
                onChange={(e) =>
                  setCaption(e.target.value.slice(0, MAX_CAPTION_LENGTH))
                }
                placeholder="Tulis keterangan..."
                rows={7}
                className="w-full resize-none bg-transparent text-sm leading-relaxed text-black placeholder:text-neutral-400 focus:outline-none"
              />
              <div className="flex items-center justify-end pt-2">
                <span className="text-xs text-neutral-400">
                  {caption.length.toLocaleString("id-ID")}/
                  {MAX_CAPTION_LENGTH.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3">
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Add location"
                className="w-full bg-transparent text-sm text-black placeholder:text-neutral-500 focus:outline-none"
              />
              <MapPin
                className="ml-2 h-4 w-4 shrink-0 text-neutral-600"
                strokeWidth={1.8}
              />
            </div>

            <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3">
              <input
                type="text"
                value={collaborators}
                onChange={(e) => setCollaborators(e.target.value)}
                placeholder="Add collaborators"
                className="w-full bg-transparent text-sm text-black placeholder:text-neutral-500 focus:outline-none"
              />
              <UserPlus
                className="ml-2 h-4 w-4 shrink-0 text-neutral-600"
                strokeWidth={1.8}
              />
            </div>

            <div className="border-t border-neutral-200 px-4 py-3.5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-black">Add AI label</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={aiLabel}
                  onClick={() => setAiLabel((prev) => !prev)}
                  className={`relative h-6 w-11 rounded-full transition-colors ${
                    aiLabel ? "bg-red-600" : "bg-neutral-300"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      aiLabel ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-neutral-500">
                Label ini diperlukan untuk foto atau video realistis yang dibuat
                dengan AI. Anggota keluarga akan melihatnya di postingan Anda.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}