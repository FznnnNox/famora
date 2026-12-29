"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

interface DeleteConfirmDialogProps {
  onCancel: () => void;
  onConfirm: () => Promise<boolean>;
}

export default function DeleteConfirmDialog({
  onCancel,
  onConfirm,
}: DeleteConfirmDialogProps) {
  const [deleting, setDeleting] = useState(false);

  const handleConfirm = async () => {
    if (deleting) return;
    setDeleting(true);
    await onConfirm();
    setDeleting(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Konfirmasi hapus postingan"
      onClick={() => !deleting && onCancel()}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs overflow-hidden rounded-2xl bg-white text-center shadow-2xl"
      >
        <div className="px-6 py-6">
          <h3 className="text-base font-bold text-black">Hapus postingan?</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
            Postingan ini akan dihapus secara permanen dan tidak bisa
            dikembalikan.
          </p>
        </div>
        <button
          type="button"
          disabled={deleting}
          onClick={handleConfirm}
          className="flex w-full items-center justify-center gap-2 border-t border-neutral-200 py-3.5 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
        >
          {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
          Hapus
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={onCancel}
          className="w-full border-t border-neutral-200 py-3.5 text-sm font-medium text-black transition hover:bg-neutral-50 disabled:opacity-50"
        >
          Batal
        </button>
      </div>
    </div>
  );
}