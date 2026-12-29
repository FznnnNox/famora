"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const STORAGE_KEY = "famora:messages-last-seen";

export function markMessagesAsSeen() {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, new Date().toISOString());
  window.dispatchEvent(new Event("famora:messages-seen"));
}

export function playMessageSound() {
  if (typeof window === "undefined") return;

  try {
    const audio = new Audio("/sounds/notif.mp3");
    audio.volume = 0.6;
    audio.play().catch(() => {
      // Abaikan jika browser memblokir autoplay sebelum ada interaksi user
    });
  } catch {
    // Abaikan error audio
  }
}

export function useUnreadMessages(userId: string | null) {
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnread = useCallback(async () => {
    if (!userId) {
      setUnreadCount(0);
      return;
    }

    const lastSeen =
      typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;

    const supabase = createClient();
    let query = supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("receiver_id", userId);

    if (lastSeen) {
      query = query.gt("created_at", lastSeen);
    }

    const { count, error } = await query;
    if (!error && typeof count === "number") {
      setUnreadCount(count);
    }
  }, [userId]);

  useEffect(() => {
    fetchUnread();

    const handleSeen = () => setUnreadCount(0);
    window.addEventListener("famora:messages-seen", handleSeen);
    window.addEventListener("storage", fetchUnread);

    return () => {
      window.removeEventListener("famora:messages-seen", handleSeen);
      window.removeEventListener("storage", fetchUnread);
    };
  }, [fetchUnread]);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();

    const channel = supabase
      .channel(`famora-unread-dm-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `receiver_id=eq.${userId}`,
        },
        () => {
          // Putar suara notifikasi saat pesan masuk
          playMessageSound();

          // Jika sedang membuka halaman /messages, langsung tandai terbaca
          if (
            typeof window !== "undefined" &&
            window.location.pathname.startsWith("/messages")
          ) {
            markMessagesAsSeen();
            return;
          }
          setUnreadCount((prev) => prev + 1);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return unreadCount;
}