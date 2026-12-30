"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";

export interface UploadProgressDetail {
  visible: boolean;
  progress: number;
  status: "uploading" | "saving" | "done" | "error";
  thumbnailUrl?: string | null;
  errorMessage?: string;
}

export const UPLOAD_PROGRESS_EVENT = "famora:upload-progress";

export function emitUploadProgress(detail: UploadProgressDetail) {
  window.dispatchEvent(
    new CustomEvent<UploadProgressDetail>(UPLOAD_PROGRESS_EVENT, { detail })
  );
}

export default function UploadProgressBar({
  visible,
  progress,
  status,
  thumbnailUrl,
  errorMessage,
}: UploadProgressDetail) {
  if (!visible) return null;

  const label =
    status === "uploading"
      ? `Mengunggah postingan... ${progress}%`
      : status === "saving"
        ? "Menyelesaikan..."
        : status === "done"
          ? "Postingan berhasil dibagikan!"
          : errorMessage || "Gagal mengunggah postingan.";

  const barColor =
    status === "error"
      ? "bg-red-500"
      : status === "done"
        ? "bg-emerald-500"
        : "bg-gradient-to-r from-[#FCAF45] via-[#E1306C] to-[#7C3AED]";

  return (
    <div className="w-full bg-white/95 backdrop-blur-sm">
      <div className="flex items-center gap-3 px-4 py-2.5">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt="Preview upload"
            className="h-9 w-9 shrink-0 rounded-md border border-neutral-200 object-cover"
          />
        ) : (
          <div className="h-9 w-9 shrink-0 rounded-md bg-neutral-100" />
        )}

        <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <p className="truncate text-xs font-semibold text-neutral-900">
            {label}
          </p>
          {status === "done" && (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          )}
          {status === "error" && (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
          )}
        </div>
      </div>

      <div className="h-[3px] w-full overflow-hidden bg-neutral-100">
        <div
          className={`h-full transition-all duration-300 ease-out ${barColor}`}
          style={{
            width:
              status === "saving" || status === "done"
                ? "100%"
                : `${Math.max(4, progress)}%`,
          }}
        />
      </div>
    </div>
  );
}