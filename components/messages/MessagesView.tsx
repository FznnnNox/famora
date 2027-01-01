"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { markMessagesAsSeen } from "@/hooks/useUnreadMessages";
import { createClient } from "@/lib/supabase/client";
import ChatDetailsPanel from "./ChatDetailsPanel";
import ChatPane from "./ChatPane";
import ConversationSidebar from "./ConversationSidebar";
import NewChatModal from "./NewChatModal";
import type { ChatPeerSettings, DbMessage, ProfileItem } from "./types";
import {
  encodeImageMessage,
  encodeVoiceMessage,
  getChatSeenMap,
  getChatSettingsMap,
  saveChatSeen,
  saveChatSettingsMap,
} from "./utils";

const VOICE_PREFIX = "__famora_voice__:";

function formatMessagePreview(content: string, isFromMe: boolean) {
  if (content.trim().startsWith(VOICE_PREFIX)) {
    return isFromMe ? "Kamu mengirim pesan suara" : "Mengirim pesan suara";
  }
  return content;
}

function MessagesViewContent() {
  const searchParams = useSearchParams();
  const initialUserId = searchParams.get("user");

  const [myProfile, setMyProfile] = useState<ProfileItem | null>(null);
  const [members, setMembers] = useState<ProfileItem[]>([]);
  const [messages, setMessages] = useState<DbMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);

  const [seenMap, setSeenMap] = useState<Record<string, string>>({});
  const [settingsMap, setSettingsMap] = useState<
    Record<string, ChatPeerSettings>
  >({});
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [deletingChat, setDeletingChat] = useState(false);
  const [tab, setTab] = useState<"messages" | "requests">("messages");
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);

  const markChatRead = useCallback(
    async (peerId: string) => {
      saveChatSeen(peerId);
      setSeenMap(getChatSeenMap());
      markMessagesAsSeen();

      if (!myProfile?.id) return;
      const now = new Date().toISOString();
      const supabase = createClient();

      // Update optimistik di state lokal
      setMessages((prev) =>
        prev.map((m) =>
          m.sender_id === peerId &&
          m.receiver_id === myProfile.id &&
          !m.read_at
            ? { ...m, delivered_at: m.delivered_at || now, read_at: now }
            : m,
        ),
      );

      const { error } = await supabase
        .from("messages")
        .update({ delivered_at: now, read_at: now })
        .eq("sender_id", peerId)
        .eq("receiver_id", myProfile.id)
        .is("read_at", null);

      if (error) {
        console.error("Gagal update read_at:", error.message);
      }
    },
    [myProfile?.id],
  );

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      return;
    }

    const { data: profileData } = await supabase
      .from("profiles")
      .select("id, username, full_name, avatar_url, family_id")
      .eq("id", user.id)
      .maybeSingle();

    const currentProfile: ProfileItem = profileData || {
      id: user.id,
      username: user.email?.split("@")[0] || "user",
      full_name: user.email?.split("@")[0] || "user",
      avatar_url: null,
      family_id: null,
    };
    setMyProfile(currentProfile);

    let membersQuery = supabase
      .from("profiles")
      .select("id, username, full_name, avatar_url, family_id")
      .neq("id", user.id)
      .order("username", { ascending: true });

    if (currentProfile.family_id) {
      membersQuery = membersQuery.eq("family_id", currentProfile.family_id);
    }

    const [membersRes, messagesRes] = await Promise.all([
      membersQuery,
      supabase
        .from("messages")
        .select(
          "id, sender_id, receiver_id, content, created_at, deleted_by_sender, deleted_by_receiver, delivered_at, read_at",
        )
        .or(
          `and(sender_id.eq.${user.id},deleted_by_sender.eq.false),and(receiver_id.eq.${user.id},deleted_by_receiver.eq.false)`,
        )
        .order("created_at", { ascending: true }),
    ]);

    if (membersRes.error) {
      console.error("Gagal memuat anggota:", membersRes.error.message);
    } else {
      setMembers((membersRes.data || []) as ProfileItem[]);
    }

    if (messagesRes.error) {
      console.error("Gagal memuat pesan:", messagesRes.error.message);
    } else {
      const loadedMessages = (messagesRes.data || []) as DbMessage[];
      setMessages(loadedMessages);

      // Tandai pesan masuk yang belum berstatus delivered saat halaman dibuka
      const hasUndelivered = loadedMessages.some(
        (m) => m.receiver_id === user.id && !m.delivered_at,
      );
      if (hasUndelivered) {
        const now = new Date().toISOString();
        const { error } = await supabase
          .from("messages")
          .update({ delivered_at: now })
          .eq("receiver_id", user.id)
          .is("delivered_at", null);

        if (error) {
          console.error("Gagal update delivered_at:", error.message);
        }
      }
    }

    setSeenMap(getChatSeenMap());
    setSettingsMap(getChatSettingsMap());
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (
      !loading &&
      initialUserId &&
      members.some((m) => m.id === initialUserId)
    ) {
      setSelectedUserId(initialUserId);
      setIsDetailsOpen(false);
      markChatRead(initialUserId);
    }
  }, [loading, initialUserId, members, markChatRead]);

  // Presence global untuk melacak pengguna yang sedang online
  useEffect(() => {
    if (!myProfile?.id) return;
    const supabase = createClient();

    const presenceChannel = supabase.channel("famora-online-users", {
      config: { presence: { key: myProfile.id } },
    });

    presenceChannel
      .on("presence", { event: "sync" }, () => {
        const state = presenceChannel.presenceState();
        setOnlineUserIds(Object.keys(state));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await presenceChannel.track({ online_at: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(presenceChannel);
    };
  }, [myProfile?.id]);

  // Realtime INSERT & UPDATE pesan
  useEffect(() => {
    if (!myProfile?.id) return;
    const supabase = createClient();

    const channel = supabase
      .channel(`famora-messages-${myProfile.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const newMsg = payload.new as DbMessage;
          const isMine = newMsg.sender_id === myProfile.id;
          const isForMe = newMsg.receiver_id === myProfile.id;

          if (!isMine && !isForMe) return;
          if (isMine && newMsg.deleted_by_sender) return;
          if (isForMe && newMsg.deleted_by_receiver) return;

          setMessages((prev) => {
            const exists = prev.some((m) => m.id === newMsg.id);
            const next = exists ? prev : [...prev, newMsg];

            // Jika lawan bicara membalas, pesan kita sebelumnya otomatis dianggap terbaca
            if (isForMe) {
              const now = new Date().toISOString();
              return next.map((m) =>
                m.sender_id === myProfile.id &&
                m.receiver_id === newMsg.sender_id &&
                !m.read_at
                  ? { ...m, delivered_at: m.delivered_at || now, read_at: now }
                  : m,
              );
            }

            return next;
          });

          if (isForMe) {
            if (selectedUserId === newMsg.sender_id) {
              markChatRead(newMsg.sender_id);
            } else if (!newMsg.delivered_at) {
              const now = new Date().toISOString();
              supabase
                .from("messages")
                .update({ delivered_at: now })
                .eq("id", newMsg.id)
                .is("delivered_at", null)
                .then(({ error }) => {
                  if (error) {
                    console.error(
                      "Gagal update delivered_at (realtime):",
                      error.message,
                    );
                  }
                });
            }
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const updated = payload.new as DbMessage;
          const hiddenForMe =
            (updated.sender_id === myProfile.id && updated.deleted_by_sender) ||
            (updated.receiver_id === myProfile.id &&
              updated.deleted_by_receiver);

          setMessages((prev) => {
            if (hiddenForMe) {
              return prev.filter((m) => m.id !== updated.id);
            }
            return prev.map((m) =>
              m.id === updated.id ? { ...m, ...updated } : m,
            );
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [myProfile?.id, selectedUserId, markChatRead]);

  const conversations = useMemo(() => {
    if (!myProfile) return [];

    const lastMsgMap = new Map<string, DbMessage>();
    const unreadMap = new Map<string, number>();

    for (const msg of messages) {
      const otherId =
        msg.sender_id === myProfile.id ? msg.receiver_id : msg.sender_id;

      const existing = lastMsgMap.get(otherId);
      if (
        !existing ||
        new Date(msg.created_at).getTime() >
          new Date(existing.created_at).getTime()
      ) {
        lastMsgMap.set(otherId, msg);
      }

      if (msg.receiver_id === myProfile.id && msg.sender_id !== myProfile.id) {
        const lastSeenPeer = seenMap[msg.sender_id];
        const msgTime = new Date(msg.created_at).getTime();
        const seenTime = lastSeenPeer ? new Date(lastSeenPeer).getTime() : 0;

        if (msgTime > seenTime && selectedUserId !== msg.sender_id) {
          unreadMap.set(msg.sender_id, (unreadMap.get(msg.sender_id) || 0) + 1);
        }
      }
    }

    const q = searchQuery.trim().toLowerCase();

    return members
      .map((member) => {
        const rawLastMsg = lastMsgMap.get(member.id) || null;
        const lastMsg = rawLastMsg
          ? {
              ...rawLastMsg,
              content: formatMessagePreview(
                rawLastMsg.content,
                rawLastMsg.sender_id === myProfile.id,
              ),
            }
          : null;

        return {
          member,
          lastMsg,
          unreadCount: unreadMap.get(member.id) || 0,
        };
      })
      .filter(({ member }) => {
        if (!q) return true;
        const name = (member.full_name || "").toLowerCase();
        const uname = member.username.toLowerCase();
        return name.includes(q) || uname.includes(q);
      })
      .sort((a, b) => {
        const timeA = a.lastMsg ? new Date(a.lastMsg.created_at).getTime() : 0;
        const timeB = b.lastMsg ? new Date(b.lastMsg.created_at).getTime() : 0;
        if (timeA !== timeB) return timeB - timeA;
        return a.member.username.localeCompare(b.member.username);
      });
  }, [members, messages, myProfile, searchQuery, seenMap, selectedUserId]);

  const selectedMember = members.find((m) => m.id === selectedUserId) ?? null;

  const activeMessages = useMemo(() => {
    if (!myProfile || !selectedUserId) return [];
    return messages.filter(
      (m) =>
        (m.sender_id === myProfile.id && m.receiver_id === selectedUserId) ||
        (m.sender_id === selectedUserId && m.receiver_id === myProfile.id),
    );
  }, [messages, myProfile, selectedUserId]);

  const activePeerSettings: ChatPeerSettings = selectedUserId
    ? settingsMap[selectedUserId] || {}
    : {};

  const insertMessage = async (content: string) => {
    if (!myProfile || !selectedMember) return;
    const supabase = createClient();
    const isPeerOnline = onlineUserIds.includes(selectedMember.id);

    const { data, error } = await supabase
      .from("messages")
      .insert({
        sender_id: myProfile.id,
        receiver_id: selectedMember.id,
        content,
        delivered_at: isPeerOnline ? new Date().toISOString() : null,
      })
      .select(
        "id, sender_id, receiver_id, content, created_at, deleted_by_sender, deleted_by_receiver, delivered_at, read_at",
      )
      .single();

    if (error) {
      console.error("Gagal mengirim pesan:", error.message);
      alert(`Gagal mengirim pesan: ${error.message}`);
      return;
    }

    if (data) {
      const inserted = data as DbMessage;
      setMessages((prev) =>
        prev.some((m) => m.id === inserted.id) ? prev : [...prev, inserted],
      );
    }
  };

  const handleSelectUser = (userId: string) => {
    setSelectedUserId(userId);
    setIsDetailsOpen(false);
    markChatRead(userId);
  };

  const handleUpdatePeerSettings = (patch: Partial<ChatPeerSettings>) => {
    if (!selectedUserId) return;
    setSettingsMap((prev) => {
      const next = {
        ...prev,
        [selectedUserId]: {
          ...(prev[selectedUserId] || {}),
          ...patch,
        },
      };
      saveChatSettingsMap(next);
      return next;
    });
  };

  const handleDeleteChat = async () => {
    if (!myProfile || !selectedMember || deletingChat) return;
    setDeletingChat(true);
    try {
      const supabase = createClient();

      const [sentRes, receivedRes] = await Promise.all([
        supabase
          .from("messages")
          .update({ deleted_by_sender: true })
          .eq("sender_id", myProfile.id)
          .eq("receiver_id", selectedMember.id),
        supabase
          .from("messages")
          .update({ deleted_by_receiver: true })
          .eq("sender_id", selectedMember.id)
          .eq("receiver_id", myProfile.id),
      ]);

      if (sentRes.error || receivedRes.error) {
        const msg = sentRes.error?.message || receivedRes.error?.message;
        console.error("Gagal menghapus obrolan:", msg);
        alert("Gagal menghapus obrolan: " + msg);
        return;
      }

      setMessages((prev) =>
        prev.filter(
          (m) =>
            !(
              (m.sender_id === myProfile.id &&
                m.receiver_id === selectedMember.id) ||
              (m.sender_id === selectedMember.id &&
                m.receiver_id === myProfile.id)
            ),
        ),
      );
      setIsDetailsOpen(false);
    } finally {
      setDeletingChat(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !myProfile || !selectedMember || sending) return;

    setSending(true);
    try {
      await insertMessage(content);
      setDraft("");
    } finally {
      setSending(false);
    }
  };

  const handleSendImages = async (files: File[], caption: string) => {
    if (!myProfile || !selectedMember || uploadingMedia) return;
    setUploadingMedia(true);
    try {
      const supabase = createClient();
      for (const file of files) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const filePath = `${myProfile.id}/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("chat-media")
          .upload(filePath, file, { cacheControl: "3600", upsert: false });

        if (uploadError) {
          console.error("Gagal upload gambar:", uploadError.message);
          alert(`Gagal mengunggah gambar: ${uploadError.message}`);
          return;
        }

        const { data: urlData } = supabase.storage
          .from("chat-media")
          .getPublicUrl(filePath);

        await insertMessage(encodeImageMessage(urlData.publicUrl));
      }

      if (caption) {
        await insertMessage(caption);
        setDraft("");
      }
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleSendVoice = async (blob: Blob) => {
    if (!myProfile || !selectedMember || uploadingMedia) return;
    setUploadingMedia(true);
    try {
      const supabase = createClient();
      const filePath = `${myProfile.id}/voice-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.webm`;

      const { error: uploadError } = await supabase.storage
        .from("chat-media")
        .upload(filePath, blob, {
          contentType: "audio/webm",
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        console.error("Gagal upload audio:", uploadError.message);
        alert(`Gagal mengunggah pesan suara: ${uploadError.message}`);
        return;
      }

      const { data: urlData } = supabase.storage
        .from("chat-media")
        .getPublicUrl(filePath);

      await insertMessage(encodeVoiceMessage(urlData.publicUrl));
    } finally {
      setUploadingMedia(false);
    }
  };

  return (
    <>
      <div className="flex h-screen flex-1 overflow-hidden bg-white pb-16 sm:pb-0">
        <ConversationSidebar
          myProfile={myProfile}
          conversations={conversations}
          loading={loading}
          selectedUserId={selectedUserId}
          searchQuery={searchQuery}
          tab={tab}
          isHiddenOnMobile={!!selectedMember}
          onSearchChange={setSearchQuery}
          onTabChange={setTab}
          onSelectUser={handleSelectUser}
          onOpenNewChat={() => setIsNewChatOpen(true)}
        />

        <div
          className={`h-full flex-1 overflow-hidden ${
            selectedMember && isDetailsOpen ? "hidden lg:flex" : "flex"
          }`}
        >
          <ChatPane
            myId={myProfile?.id}
            selectedMember={selectedMember}
            activeMessages={activeMessages}
            peerSettings={activePeerSettings}
            isDetailsOpen={isDetailsOpen}
            draft={draft}
            sending={sending}
            uploadingMedia={uploadingMedia}
            onDraftChange={setDraft}
            onSend={handleSend}
            onSendImages={handleSendImages}
            onSendVoice={handleSendVoice}
            onBack={() => {
              setSelectedUserId(null);
              setIsDetailsOpen(false);
            }}
            onOpenNewChat={() => setIsNewChatOpen(true)}
            onToggleDetails={() => setIsDetailsOpen((prev) => !prev)}
          />
        </div>

        {selectedMember && isDetailsOpen && (
          <ChatDetailsPanel
            member={selectedMember}
            settings={activePeerSettings}
            deleting={deletingChat}
            onClose={() => setIsDetailsOpen(false)}
            onUpdateSettings={handleUpdatePeerSettings}
            onDeleteChat={handleDeleteChat}
          />
        )}
      </div>

      <NewChatModal
        isOpen={isNewChatOpen}
        members={members}
        onClose={() => setIsNewChatOpen(false)}
        onSelectMember={handleSelectUser}
      />
    </>
  );
}

export default function MessagesView() {
  return (
    <Suspense fallback={<div className="flex h-screen flex-1 bg-white" />}>
      <MessagesViewContent />
    </Suspense>
  );
}