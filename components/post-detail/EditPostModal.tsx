"use client";

import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  MapPin,
  Trash2,
  UserPlus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PostAvatar from "./PostAvatar";
import { EditableMediaItem, FeedPost } from "./types";
import { isVideoUrl, MAX_CAPTION_LENGTH } from "./utils";

interface EditPostModalProps {
  post: FeedPost;
  myId: string | null;
  initialSlide: number;
  onClose: () => void;
  onSave: (
    postId: string,
    newCaption: string,
    newMediaUrls: string[],
  ) => Promise<boolean>;
}

export default function EditPostModal({
  post,
  myId,
  initialSlide,
  onClose,
  onSave,
}: EditPostModalProps) {
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const addInputRef = useRef<HTMLInputElement>(null);

  const [editCaption, setEditCaption] = useState(post.caption || "");
  const [editMedia, setEditMedia] = useState<EditableMediaItem[]>(
    (post.media_urls || []).map((url) => ({
      url,
      isVideo: isVideoUrl(url),
    })),
  );
  const [editSlide, setEditSlide] = useState(
    initialSlide < (post.media_urls?.length || 0) ? initialSlide : 0,
  );
  const [editLocation, setEditLocation] = useState("");
  const [editCollaborators, setEditCollaborators] = useState("");
  const [editAiLabel, setEditAiLabel] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const author = post.profiles;
  const username = author?.username || "user";
  const activeEditItem = editMedia[editSlide];
  const isEditItemVideo = activeEditItem
    ? (activeEditItem.isVideo ?? isVideoUrl(activeEditItem.url))
    : false;

  const handleReplaceImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    const isVideo = file.type.startsWith("video/");
    setEditMedia((prev) =>
      prev.map((item, idx) =>
        idx === editSlide ? { url: previewUrl, file, isVideo } : item,
      ),
    );
    e.target.value = "";
  };

  const handleAddImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const newItems: EditableMediaItem[] = files.map((file) => ({
      url: URL.createObjectURL(file),
      file,
      isVideo: file.type.startsWith("video/"),
    }));
    setEditMedia((prev) => {
      const updated = [...prev, ...newItems];
      setEditSlide(updated.length - 1);
      return updated;
    });
    e.target.value = "";
  };

  const handleRemoveImage = () => {
    if (editMedia.length <= 1) return;
    setEditMedia((prev) => {
      const next = prev.filter((_, idx) => idx !== editSlide);
      setEditSlide((curr) => (curr >= next.length ? next.length - 1 : curr));
      return next;
    });
  };

  const handleSaveEdit = async () => {
    if (savingEdit || editMedia.length === 0) return;
    setSavingEdit(true);

    try {
      const supabase = createClient();
      const finalUrls: string[] = [];

      for (const item of editMedia) {
        if (item.file && myId) {
          const isVideo = item.file.type.startsWith("video/");
          const defaultExt = isVideo ? "mp4" : "jpg";
          const ext =
            item.file.name.split(".").pop()?.toLowerCase() || defaultExt;
          const filePath = `${myId}/${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}.${ext}`;

          const { error: uploadError } = await supabase.storage
            .from("posts")
            .upload(filePath, item.file, {
              upsert: false,
              contentType:
                item.file.type || (isVideo ? "video/mp4" : "image/jpeg"),
            });

          if (uploadError) {
            console.error("Gagal upload media baru:", uploadError.message);
            setSavingEdit(false);
            return;
          }

          const { data: publicData } = supabase.storage
            .from("posts")
            .getPublicUrl(filePath);

          finalUrls.push(publicData.publicUrl);
        } else {
          finalUrls.push(item.url);
        }
      }

      const ok = await onSave(post.id, editCaption.trim(), finalUrls);
      if (ok) {
        onClose();
      }
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Edit info"
      onClick={() => !savingEdit && onClose()}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[88vh] max-h-[600px] w-full max-w-[880px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* Top Bar: Cancel | Edit info | Done */}
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-5 py-3">
          <button
            type="button"
            disabled={savingEdit}
            onClick={onClose}
            className="text-sm font-medium text-neutral-700 transition hover:text-black disabled:opacity-50"
          >
            Cancel
          </button>
          <h2 className="text-sm font-bold text-black">Edit info</h2>
          <button
            type="button"
            disabled={savingEdit || editMedia.length === 0}
            onClick={handleSaveEdit}
            className="flex items-center gap-1.5 text-sm font-bold text-red-600 transition hover:text-red-700 disabled:opacity-50"
          >
            {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Done
          </button>
        </div>

        {/* Hidden File Inputs */}
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/*,video/mp4,video/webm,video/quicktime"
          onChange={handleReplaceImage}
          className="hidden"
        />
        <input
          ref={addInputRef}
          type="file"
          accept="image/*,video/mp4,video/webm,video/quicktime"
          multiple
          onChange={handleAddImages}
          className="hidden"
        />

        {/* Split-Screen Body */}
        <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[1.25fr_1fr]">
          {/* Kiri: Preview Media + Kontrol Edit Media */}
          <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-black md:aspect-auto md:h-full">
            {activeEditItem &&
              (isEditItemVideo ? (
                <video
                  key={activeEditItem.url}
                  src={activeEditItem.url}
                  controls
                  playsInline
                  loop
                  muted
                  className="h-full w-full bg-black object-contain"
                />
              ) : (
                <img
                  src={activeEditItem.url}
                  alt="Pratinjau postingan"
                  className="h-full w-full object-cover"
                />
              ))}

            {editMedia.length > 1 && (
              <>
                <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
                  {editSlide + 1}/{editMedia.length}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setEditSlide(
                      (prev) => (prev - 1 + editMedia.length) % editMedia.length,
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
                    setEditSlide((prev) => (prev + 1) % editMedia.length)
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
              {isEditItemVideo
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
              {editMedia.length > 1 && (
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  aria-label="Hapus media ini"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600/90 text-white transition hover:bg-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Kanan: Panel Scrollable */}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto border-t border-neutral-200 bg-white md:border-l md:border-t-0">
            <div className="flex items-center gap-3 px-4 pt-4">
              <PostAvatar url={author?.avatar_url} alt={username} />
              <span className="truncate text-sm font-bold text-black">
                {username}
              </span>
            </div>

            <div className="px-4 pb-3 pt-3">
              <textarea
                value={editCaption}
                onChange={(e) =>
                  setEditCaption(e.target.value.slice(0, MAX_CAPTION_LENGTH))
                }
                placeholder="Tulis keterangan..."
                rows={7}
                className="w-full resize-none bg-transparent text-sm leading-relaxed text-black placeholder:text-neutral-400 focus:outline-none"
              />
              <div className="flex items-center justify-end pt-2">
                <span className="text-xs text-neutral-400">
                  {editCaption.length.toLocaleString("id-ID")}/
                  {MAX_CAPTION_LENGTH.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3">
              <input
                type="text"
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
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
                value={editCollaborators}
                onChange={(e) => setEditCollaborators(e.target.value)}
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
                  aria-checked={editAiLabel}
                  onClick={() => setEditAiLabel((prev) => !prev)}
                  className={`relative h-6 w-11 rounded-full transition-colors ${
                    editAiLabel ? "bg-red-600" : "bg-neutral-300"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      editAiLabel ? "translate-x-5" : "translate-x-0.5"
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