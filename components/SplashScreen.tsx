"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import famoraLogo from "@/app/icon.png";

export default function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    // Hanya tampil sekali per sesi tab browser
    if (sessionStorage.getItem("famora_splash_shown")) {
      setVisible(false);
      return;
    }

    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, 1500); // Tampil 1.5 detik

    const removeTimer = setTimeout(() => {
      setVisible(false);
      sessionStorage.setItem("famora_splash_shown", "true");
    }, 2000); // Selesai fade-out 500ms setelahnya

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white transition-opacity duration-500 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center gap-3">
        <Image
          src={famoraLogo}
          alt="Famora"
          width={96}
          height={96}
          priority
          className="h-24 w-24 object-contain"
        />
        <span className="text-2xl font-bold tracking-tight text-neutral-950">
          Famora
        </span>
      </div>
    </div>
  );
}