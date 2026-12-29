"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type InstallEvent = Event & { prompt: () => Promise<void> };

// Ditangkap sejak file dimuat, supaya event tidak terlewat sebelum modal tampil
let savedEvent: InstallEvent | null = null;

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    savedEvent = e as InstallEvent;
    window.dispatchEvent(new Event("famora:installready"));
  });
}

export default function InstallModal() {
  const [mode, setMode] = useState<"hidden" | "prompt" | "ios">("hidden");

  useEffect(() => {
    // Sudah dibuka sebagai aplikasi: tidak perlu ditawari lagi
    if (window.matchMedia("(display-mode: standalone)").matches) return;

    const show = () => {
      if (savedEvent) setMode("prompt");
    };
    window.addEventListener("famora:installready", show);

    const timer = setTimeout(() => {
      if (/iphone|ipad|ipod/i.test(navigator.userAgent)) setMode("ios");
      else show();
    }, 800);

    return () => {
      window.removeEventListener("famora:installready", show);
      clearTimeout(timer);
    };
  }, []);

  if (mode === "hidden") return null;

  const handleAdd = async () => {
    const event = savedEvent;
    savedEvent = null;
    setMode("hidden");
    await event?.prompt();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-title"
        className="w-full max-w-[320px] rounded-xl bg-white p-5 text-neutral-950 shadow-xl"
      >
        <h2 id="install-title" className="text-lg font-medium">
          Tambahkan ke layar utama
        </h2>

        <div className="mt-4 flex items-center gap-3">
          <Image src="/icon-192x192.png" alt="" width={40} height={40} />
          <p className="text-sm font-medium">Famora</p>
        </div>

        {mode === "ios" && (
          <p className="mt-4 text-sm text-neutral-600">
            Buka menu Share di browser, lalu pilih <b>Add to Home Screen</b>.
          </p>
        )}

        <div className="mt-5 flex justify-end gap-6 text-sm font-semibold text-blue-600">
          <button type="button" onClick={() => setMode("hidden")}>
            {mode === "ios" ? "Tutup" : "Batal"}
          </button>
          {mode === "prompt" && (
            <button type="button" onClick={handleAdd}>
              Tambah
            </button>
          )}
        </div>
      </div>
    </div>
  );
}