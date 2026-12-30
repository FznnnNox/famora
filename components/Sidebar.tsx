// "use client";

// import { useCallback, useEffect, useRef, useState } from "react";
// import Link from "next/link";
// import { usePathname, useRouter } from "next/navigation";
// import {
//   Home,
//   Clapperboard,
//   Search,
//   Heart,
//   Send,
//   Plus,
//   User,
//   LogOut,
//   Pencil,
//   UserPlus,
//   ShieldPlus,
// } from "lucide-react";
// import NotificationsDrawer from "@/components/notifications/NotificationDrawer";
// import { createClient } from "@/lib/supabase/client";
// import CreatePostModal from "@/components/CreatePostModal";
// import AddMemberModal from "@/components/AddMemberModal";
// import { useUnreadMessages } from "@/hooks/useUnreadMessages";

// const navItems = [
//   { label: "Beranda", href: "/", icon: Home },
//   { label: "Reels", href: "/reels", icon: Clapperboard },
//   { label: "Cari", href: "/explore", icon: Search },
//   { label: "Aktivitas", href: null, icon: Heart },
//   { label: "Pesan", href: "/messages", icon: Send },
// ];

// interface ProfileData {
//   username: string;
//   full_name: string;
//   avatar_url: string | null;
//   role: string;
// }

// export default function Sidebar() {
//   const [isCreateOpen, setIsCreateOpen] = useState(false);

//   const [addModalMode, setAddModalMode] = useState<"user" | "admin" | null>(
//     null,
//   );

//   const pathname = usePathname();
//   const router = useRouter();

//   const [myId, setMyId] = useState<string | null>(null);
//   const [isNotifOpen, setIsNotifOpen] = useState(false);
//   const [hasUnreadNotif, setHasUnreadNotif] = useState(false);
//   const [isProfileOpen, setIsProfileOpen] = useState(false);
//   const [profile, setProfile] = useState<ProfileData | null>(null);

//   const unreadMessages = useUnreadMessages(myId);

//   const desktopProfileRef = useRef<HTMLDivElement>(null);
//   const mobileProfileRef = useRef<HTMLDivElement>(null);

//   // Ambil data profil asli dari Supabase
//   useEffect(() => {
//     const supabase = createClient();

//     const fetchProfile = async () => {
//       const {
//         data: { user },
//         error: userError,
//       } = await supabase.auth.getUser();

//       if (userError || !user) return;

//       setMyId(user.id);

//       const { data, error } = await supabase
//         .from("profiles")
//         .select("username, full_name, avatar_url, role")
//         .eq("id", user.id)
//         .maybeSingle();

//       if (error) {
//         console.error("Gagal memuat profil:", error.message);
//       }

//       const fallbackName = user.email?.split("@")[0] || "user";
//       setProfile({
//         username: data?.username || fallbackName,
//         full_name: data?.full_name || data?.username || fallbackName,
//         avatar_url: data?.avatar_url || null,
//         role: data?.role || "user",
//       });
//     };

//     fetchProfile();
//   }, [pathname]);

//   // Cek apakah ada notifikasi terbaru (follow, suka, komentar)
//   const checkUnreadNotifications = useCallback(async () => {
//     const supabase = createClient();
//     const {
//       data: { user },
//     } = await supabase.auth.getUser();

//     if (!user) {
//       setHasUnreadNotif(false);
//       return;
//     }

//     const lastSeen =
//       localStorage.getItem("famora:notif-last-seen") ||
//       new Date(0).toISOString();

//     // Cek follow baru
//     const { count: newFollows } = await supabase
//       .from("follows")
//       .select("follower_id", { count: "exact", head: true })
//       .eq("following_id", user.id)
//       .gt("created_at", lastSeen);

//     if ((newFollows || 0) > 0) {
//       setHasUnreadNotif(true);
//       return;
//     }

//     // Ambil ID postingan milik user aktif
//     const { data: myPosts } = await supabase
//       .from("posts")
//       .select("id")
//       .eq("user_id", user.id);

//     const postIds = (myPosts || []).map((p) => p.id);
//     if (postIds.length === 0) {
//       setHasUnreadNotif(false);
//       return;
//     }

//     // Cek suka & komentar baru dari orang lain
//     const [likesRes, commentsRes] = await Promise.all([
//       supabase
//         .from("likes")
//         .select("user_id", { count: "exact", head: true })
//         .in("post_id", postIds)
//         .neq("user_id", user.id)
//         .gt("created_at", lastSeen),
//       supabase
//         .from("comments")
//         .select("id", { count: "exact", head: true })
//         .in("post_id", postIds)
//         .neq("user_id", user.id)
//         .gt("created_at", lastSeen),
//     ]);

//     const totalUnread = (likesRes.count || 0) + (commentsRes.count || 0);
//     setHasUnreadNotif(totalUnread > 0);
//   }, []);

//   useEffect(() => {
//     checkUnreadNotifications();

//     const interval = setInterval(checkUnreadNotifications, 15000);
//     const handleRead = () => setHasUnreadNotif(false);
//     const handleFocus = () => checkUnreadNotifications();

//     window.addEventListener("famora:notifications-read", handleRead);
//     window.addEventListener("focus", handleFocus);

//     return () => {
//       clearInterval(interval);
//       window.removeEventListener("famora:notifications-read", handleRead);
//       window.removeEventListener("focus", handleFocus);
//     };
//   }, [checkUnreadNotifications]);

//   // Tutup dropdown profil saat klik di luar area
//   useEffect(() => {
//     const handleClickOutside = (e: MouseEvent) => {
//       const target = e.target as Node;
//       if (
//         desktopProfileRef.current &&
//         !desktopProfileRef.current.contains(target) &&
//         mobileProfileRef.current &&
//         !mobileProfileRef.current.contains(target)
//       ) {
//         setIsProfileOpen(false);
//       }
//     };

//     if (isProfileOpen) {
//       document.addEventListener("mousedown", handleClickOutside);
//     }
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, [isProfileOpen]);

//   const handleToggleNotif = () => {
//     setIsProfileOpen(false);
//     setIsNotifOpen((prev) => {
//       const next = !prev;
//       if (next) {
//         localStorage.setItem(
//           "famora:notif-last-seen",
//           new Date().toISOString(),
//         );
//         setHasUnreadNotif(false);
//         window.dispatchEvent(new Event("famora:notifications-read"));
//       }
//       return next;
//     });
//   };

//   const handleLogout = async () => {
//     const supabase = createClient();
//     await supabase.auth.signOut();
//     setIsProfileOpen(false);
//     router.push("/login");
//     router.refresh();
//   };

//   const handleOpenCreate = () => {
//     setIsNotifOpen(false);
//     setIsProfileOpen(false);
//     setIsCreateOpen(true);
//   };

//   const expandClasses = isNotifOpen
//     ? "w-20"
//     : "w-20 hover:w-60 hover:border-r hover:border-neutral-200 hover:shadow-[4px_0_24px_rgba(0,0,0,0.06)]";

//   const labelClasses = isNotifOpen
//     ? "opacity-0 pointer-events-none"
//     : "opacity-0 pointer-events-none transition-opacity duration-200 group-hover:opacity-100 group-hover:delay-75";

//   const isAdmin = profile?.role === "admin";
//   const displayName = profile?.full_name || "Memuat...";
//   const displayUsername = profile?.username ? `@${profile.username}` : "";
//   const profileHref = profile?.username ? `/profile/${profile.username}` : "#";

//   const renderAvatar = (sizeClass = "h-6 w-6", iconClass = "mt-1 h-5 w-5") => {
//     if (profile?.avatar_url) {
//       return (
//         <img
//           src={profile.avatar_url}
//           alt={displayName}
//           className={`${sizeClass} shrink-0 rounded-full object-cover`}
//         />
//       );
//     }

//     return (
//       <div
//         className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-200 text-neutral-500`}
//       >
//         <User className={`${iconClass} fill-neutral-500 stroke-none`} />
//       </div>
//     );
//   };

//   return (
//     <>
//       {/* Spacer Desktop */}
//       <div className="hidden w-20 shrink-0 sm:block" aria-hidden="true" />

//       {/* Sidebar Desktop / Tablet */}
//       <aside
//         className={`group fixed left-0 top-0 z-50 hidden h-dvh flex-col justify-between gap-4 overflow-hidden bg-white px-3.5 py-5 transition-all duration-300 ease-out sm:flex [@media(min-height:780px)]:py-8 ${expandClasses}`}
//       >
//         <div className="flex flex-col gap-5 [@media(min-height:780px)]:gap-8">
//           {/* Logo */}
//           <Link
//             href="/"
//             className="flex h-10 items-center px-2 text-xl font-extrabold tracking-tight text-black"
//           >
//             <span className="shrink-0">
//               f<span className="text-red-600">.</span>
//             </span>
//           </Link>

//           {/* Menu Navigasi */}
//           <nav className="flex flex-col gap-4 [@media(min-height:780px)]:gap-4">
//             {navItems.map((item) => {
//               const Icon = item.icon;

//               if (item.label === "Aktivitas") {
//                 return (
//                   <button
//                     key={item.label}
//                     type="button"
//                     onClick={handleToggleNotif}
//                     aria-label={item.label}
//                     className="flex w-full items-center gap-4 rounded-xl p-2.5 text-black transition-colors hover:bg-neutral-100"
//                   >
//                     <div className="relative shrink-0">
//                       <Icon
//                         className="h-6 w-6"
//                         fill={isNotifOpen ? "currentColor" : "none"}
//                         strokeWidth={2}
//                       />
//                       {hasUnreadNotif && !isNotifOpen && (
//                         <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-600" />
//                       )}
//                     </div>
//                     <span
//                       className={`whitespace-nowrap text-[15px] ${
//                         isNotifOpen ? "font-bold" : "font-medium"
//                       } ${labelClasses}`}
//                     >
//                       {item.label}
//                     </span>
//                   </button>
//                 );
//               }

//               const isActive = !isNotifOpen && pathname === item.href;
//               const isMessages = item.label === "Pesan";

//               return (
//                 <Link
//                   key={item.label}
//                   href={item.href!}
//                   onClick={() => {
//                     setIsNotifOpen(false);
//                     setIsProfileOpen(false);
//                   }}
//                   aria-label={item.label}
//                   className="flex w-full items-center gap-4 rounded-xl p-2.5 text-black transition-colors hover:bg-neutral-100"
//                 >
//                   <div className="relative shrink-0">
//                     <Icon
//                       className="h-6 w-6"
//                       fill={isActive ? "currentColor" : "none"}
//                       strokeWidth={2}
//                     />
//                     {isMessages && unreadMessages > 0 && (
//                       <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
//                         {unreadMessages > 99 ? "99+" : unreadMessages}
//                       </span>
//                     )}
//                   </div>
//                   <span
//                     className={`whitespace-nowrap text-[15px] ${
//                       isActive ? "font-bold" : "font-medium"
//                     } ${labelClasses}`}
//                   >
//                     {item.label}
//                   </span>
//                 </Link>
//               );
//             })}

//             {/* Menu Profile + Popover */}
//             <div ref={desktopProfileRef} className="relative">
//               <button
//                 type="button"
//                 onClick={() => {
//                   setIsNotifOpen(false);
//                   setIsProfileOpen((prev) => !prev);
//                 }}
//                 aria-label="Profile"
//                 className={`flex w-full items-center gap-4 rounded-xl p-2.5 text-black transition-colors hover:bg-neutral-100 ${
//                   isProfileOpen ? "bg-neutral-100" : ""
//                 }`}
//               >
//                 <div
//                   className={`shrink-0 rounded-full ${
//                     isProfileOpen ? "ring-2 ring-black" : ""
//                   }`}
//                 >
//                   {renderAvatar("h-6 w-6", "mt-1 h-5 w-5")}
//                 </div>
//                 <span
//                   className={`whitespace-nowrap text-[15px] ${
//                     isProfileOpen ? "font-bold" : "font-medium"
//                   } ${labelClasses}`}
//                 >
//                   {profile?.username || "Profile"}
//                 </span>
//               </button>

//               {isProfileOpen && (
//                 <div className="fixed bottom-16 left-20 z-[60] w-56 overflow-hidden rounded-2xl border border-neutral-200 bg-white py-2 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
//                   <Link
//                     href={profileHref}
//                     onClick={() => setIsProfileOpen(false)}
//                     className="flex items-center gap-2.5 border-b border-neutral-100 px-4 py-2.5 transition hover:bg-neutral-50"
//                   >
//                     {renderAvatar("h-9 w-9", "mt-1 h-7 w-7")}
//                     <div className="min-w-0">
//                       <p className="truncate text-sm font-bold text-black">
//                         {displayName}
//                       </p>
//                       <p className="truncate text-xs text-neutral-500">
//                         {displayUsername}
//                       </p>
//                     </div>
//                   </Link>

//                   <Link
//                     href="/profile/edit"
//                     onClick={() => setIsProfileOpen(false)}
//                     className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
//                   >
//                     <Pencil className="h-4 w-4" strokeWidth={2} />
//                     <span>Edit Profil</span>
//                   </Link>

//                   {isAdmin && (
//                     <>
//                       <button
//                         type="button"
//                         onClick={() => {
//                           setIsProfileOpen(false);
//                           setAddModalMode("user");
//                         }}
//                         className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
//                       >
//                         <UserPlus className="h-4 w-4" />
//                         <span>Tambah User</span>
//                       </button>

//                       <button
//                         type="button"
//                         onClick={() => {
//                           setIsProfileOpen(false);
//                           setAddModalMode("admin");
//                         }}
//                         className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
//                       >
//                         <ShieldPlus className="h-4 w-4" />
//                         <span>Tambah Admin</span>
//                       </button>
//                     </>
//                   )}

//                   <button
//                     type="button"
//                     onClick={handleLogout}
//                     className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
//                   >
//                     <LogOut className="h-4 w-4" strokeWidth={2} />
//                     <span>Keluar (Logout)</span>
//                   </button>
//                 </div>
//               )}
//             </div>
//           </nav>
//         </div>

//         {/* Tombol Tambah Postingan */}
//         <div className="shrink-0 pt-1">
//           <button
//             type="button"
//             onClick={handleOpenCreate}
//             aria-label="Buat Postingan"
//             className="flex w-full items-center gap-3.5 rounded-xl p-1.5 text-black transition-colors hover:bg-neutral-100"
//           >
//             <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black text-white">
//               <Plus className="h-5 w-5" strokeWidth={2.5} />
//             </div>
//             <span
//               className={`whitespace-nowrap text-[15px] font-medium ${labelClasses}`}
//             >
//               Buat
//             </span>
//           </button>
//         </div>
//       </aside>

//       {/* Bottom Navbar Khusus Mobile */}
//       <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-neutral-100 bg-white px-2 py-3 sm:hidden">
//         <Link
//           href="/"
//           onClick={() => {
//             setIsNotifOpen(false);
//             setIsProfileOpen(false);
//           }}
//           aria-label="Beranda"
//           className="p-2 text-black"
//         >
//           <Home
//             className="h-6 w-6"
//             fill={!isNotifOpen && pathname === "/" ? "currentColor" : "none"}
//             strokeWidth={2}
//           />
//         </Link>
//         <Link
//           href="/reels"
//           onClick={() => {
//             setIsNotifOpen(false);
//             setIsProfileOpen(false);
//           }}
//           aria-label="Reels"
//           className="p-2 text-black"
//         >
//           <Clapperboard
//             className="h-6 w-6"
//             fill={
//               !isNotifOpen && pathname === "/reels" ? "currentColor" : "none"
//             }
//             strokeWidth={2}
//           />
//         </Link>
//         <button
//           type="button"
//           onClick={handleOpenCreate}
//           aria-label="Buat Postingan"
//           className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-white"
//         >
//           <Plus className="h-5 w-5" strokeWidth={2.5} />
//         </button>
//         <button
//           type="button"
//           onClick={handleToggleNotif}
//           aria-label="Aktivitas"
//           className="p-2 text-black"
//         >
//           <div className="relative">
//             <Heart
//               className="h-6 w-6"
//               fill={isNotifOpen ? "currentColor" : "none"}
//               strokeWidth={2}
//             />
//             {hasUnreadNotif && !isNotifOpen && (
//               <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-600" />
//             )}
//           </div>
//         </button>

//         {/* Menu Profile Mobile */}
//         <div ref={mobileProfileRef} className="relative">
//           <button
//             type="button"
//             onClick={() => {
//               setIsNotifOpen(false);
//               setIsProfileOpen((prev) => !prev);
//             }}
//             aria-label="Profile"
//             className="p-2"
//           >
//             <div
//               className={`shrink-0 rounded-full ${
//                 isProfileOpen ? "ring-2 ring-black" : ""
//               }`}
//             >
//               {renderAvatar("h-7 w-7", "mt-1 h-6 w-6")}
//             </div>
//           </button>

//           {isProfileOpen && (
//             <div className="absolute bottom-14 right-0 z-50 w-52 overflow-hidden rounded-2xl border border-neutral-200 bg-white py-2 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
//               <Link
//                 href={profileHref}
//                 onClick={() => setIsProfileOpen(false)}
//                 className="block border-b border-neutral-100 px-4 py-2 transition hover:bg-neutral-50"
//               >
//                 <p className="truncate text-sm font-bold text-black">
//                   {displayName}
//                 </p>
//                 <p className="truncate text-xs text-neutral-500">
//                   {displayUsername}
//                 </p>
//               </Link>
//               <Link
//                 href="/profile/edit"
//                 onClick={() => setIsProfileOpen(false)}
//                 className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
//               >
//                 <Pencil className="h-4 w-4" strokeWidth={2} />
//                 <span>Edit Profil</span>
//               </Link>

//               {isAdmin && (
//                 <>
//                   <Link
//                     href="/family"
//                     onClick={() => setIsProfileOpen(false)}
//                     className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
//                   >
//                     <UserPlus className="h-4 w-4" strokeWidth={2} />
//                     <span>Tambah User</span>
//                   </Link>
//                   <Link
//                     href="/admin/families"
//                     onClick={() => setIsProfileOpen(false)}
//                     className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
//                   >
//                     <ShieldPlus className="h-4 w-4" strokeWidth={2} />
//                     <span>Tambah Admin</span>
//                   </Link>
//                 </>
//               )}

//               <button
//                 type="button"
//                 onClick={handleLogout}
//                 className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
//               >
//                 <LogOut className="h-4 w-4" strokeWidth={2} />
//                 <span>Keluar (Logout)</span>
//               </button>
//             </div>
//           )}
//         </div>
//       </nav>

//       {/* Modal / Drawer Notifikasi */}
//       <NotificationsDrawer
//         isOpen={isNotifOpen}
//         onClose={() => setIsNotifOpen(false)}
//       />

//       <CreatePostModal
//         isOpen={isCreateOpen}
//         onClose={() => setIsCreateOpen(false)}
//       />

//       {isAdmin && (
//         <AddMemberModal
//           isOpen={addModalMode !== null}
//           mode={addModalMode ?? "user"}
//           onClose={() => setAddModalMode(null)}
//         />
//       )}
//     </>
//   );
// }
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Clapperboard,
  Search,
  Heart,
  Send,
  Plus,
  User,
  LogOut,
  Pencil,
  UserPlus,
  ShieldPlus,
} from "lucide-react";
import NotificationsDrawer from "@/components/notifications/NotificationDrawer";
import { createClient } from "@/lib/supabase/client";
import CreatePostModal from "@/components/CreatePostModal";
import AddMemberModal from "@/components/AddMemberModal";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";

const navItems = [
  { label: "Beranda", href: "/", icon: Home },
  { label: "Reels", href: "/reels", icon: Clapperboard },
  { label: "Cari", href: "/explore", icon: Search },
  { label: "Aktivitas", href: null, icon: Heart },
  { label: "Pesan", href: "/messages", icon: Send },
];

interface ProfileData {
  username: string;
  full_name: string;
  avatar_url: string | null;
  role: string;
}

export default function Sidebar() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [addModalMode, setAddModalMode] = useState<"user" | "admin" | null>(
    null,
  );

  const pathname = usePathname();
  const router = useRouter();

  const [myId, setMyId] = useState<string | null>(null);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [hasUnreadNotif, setHasUnreadNotif] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);

  const unreadMessages = useUnreadMessages(myId);

  const desktopProfileRef = useRef<HTMLDivElement>(null);
  const mobileProfileRef = useRef<HTMLDivElement>(null);

  // Ambil data profil asli dari Supabase
  useEffect(() => {
    const supabase = createClient();

    const fetchProfile = async () => {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) return;

      setMyId(user.id);

      const { data, error } = await supabase
        .from("profiles")
        .select("username, full_name, avatar_url, role")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Gagal memuat profil:", error.message);
      }

      const fallbackName = user.email?.split("@")[0] || "user";
      setProfile({
        username: data?.username || fallbackName,
        full_name: data?.full_name || data?.username || fallbackName,
        avatar_url: data?.avatar_url || null,
        role: data?.role || "user",
      });
    };

    fetchProfile();
  }, [pathname]);

  // Cek apakah ada notifikasi terbaru (follow, suka, komentar)
  const checkUnreadNotifications = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setHasUnreadNotif(false);
      return;
    }

    const lastSeen =
      localStorage.getItem("famora:notif-last-seen") ||
      new Date(0).toISOString();

    // Cek follow baru
    const { count: newFollows } = await supabase
      .from("follows")
      .select("follower_id", { count: "exact", head: true })
      .eq("following_id", user.id)
      .gt("created_at", lastSeen);

    if ((newFollows || 0) > 0) {
      setHasUnreadNotif(true);
      return;
    }

    // Ambil ID postingan milik user aktif
    const { data: myPosts } = await supabase
      .from("posts")
      .select("id")
      .eq("user_id", user.id);

    const postIds = (myPosts || []).map((p) => p.id);
    if (postIds.length === 0) {
      setHasUnreadNotif(false);
      return;
    }

    // Cek suka & komentar baru dari orang lain
    const [likesRes, commentsRes] = await Promise.all([
      supabase
        .from("likes")
        .select("user_id", { count: "exact", head: true })
        .in("post_id", postIds)
        .neq("user_id", user.id)
        .gt("created_at", lastSeen),
      supabase
        .from("comments")
        .select("id", { count: "exact", head: true })
        .in("post_id", postIds)
        .neq("user_id", user.id)
        .gt("created_at", lastSeen),
    ]);

    const totalUnread = (likesRes.count || 0) + (commentsRes.count || 0);
    setHasUnreadNotif(totalUnread > 0);
  }, []);

  useEffect(() => {
    checkUnreadNotifications();

    const interval = setInterval(checkUnreadNotifications, 15000);
    const handleRead = () => setHasUnreadNotif(false);
    const handleFocus = () => checkUnreadNotifications();

    window.addEventListener("famora:notifications-read", handleRead);
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("famora:notifications-read", handleRead);
      window.removeEventListener("focus", handleFocus);
    };
  }, [checkUnreadNotifications]);

  // Tutup dropdown profil saat klik di luar area
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        desktopProfileRef.current &&
        !desktopProfileRef.current.contains(target) &&
        mobileProfileRef.current &&
        !mobileProfileRef.current.contains(target)
      ) {
        setIsProfileOpen(false);
      }
    };

    if (isProfileOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isProfileOpen]);

  const handleToggleNotif = () => {
    setIsProfileOpen(false);
    setIsNotifOpen((prev) => {
      const next = !prev;
      if (next) {
        localStorage.setItem(
          "famora:notif-last-seen",
          new Date().toISOString(),
        );
        setHasUnreadNotif(false);
        window.dispatchEvent(new Event("famora:notifications-read"));
      }
      return next;
    });
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setIsProfileOpen(false);
    router.push("/login");
    router.refresh();
  };

  const handleOpenCreate = () => {
    setIsNotifOpen(false);
    setIsProfileOpen(false);
    setIsCreateOpen(true);
  };

  const expandClasses = isNotifOpen
    ? "w-20"
    : "w-20 hover:w-60 hover:border-r hover:border-neutral-200 hover:shadow-[4px_0_24px_rgba(0,0,0,0.06)]";

  const labelClasses = isNotifOpen
    ? "opacity-0 pointer-events-none"
    : "opacity-0 pointer-events-none transition-opacity duration-200 group-hover:opacity-100 group-hover:delay-75";

  const isAdmin = profile?.role === "admin";
  const displayName = profile?.full_name || "Memuat...";
  const displayUsername = profile?.username ? `@${profile.username}` : "";
  const profileHref = profile?.username ? `/profile/${profile.username}` : "#";

  const renderAvatar = (sizeClass = "h-6 w-6", iconClass = "mt-1 h-5 w-5") => {
    if (profile?.avatar_url) {
      return (
        <img
          src={profile.avatar_url}
          alt={displayName}
          className={`${sizeClass} shrink-0 rounded-full object-cover`}
        />
      );
    }

    return (
      <div
        className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-200 text-neutral-500`}
      >
        <User className={`${iconClass} fill-neutral-500 stroke-none`} />
      </div>
    );
  };

  return (
    <>
      {/* Spacer Desktop */}
      <div className="hidden w-20 shrink-0 sm:block" aria-hidden="true" />

      {/* Sidebar Desktop / Tablet */}
      <aside
        className={`group fixed left-0 top-0 z-50 hidden h-dvh flex-col justify-between gap-4 overflow-hidden bg-white px-3.5 py-5 transition-all duration-300 ease-out sm:flex [@media(min-height:780px)]:py-8 ${expandClasses}`}
      >
        <div className="flex flex-col gap-5 [@media(min-height:780px)]:gap-8">
          {/* Logo */}
          <Link
            href="/"
            className="flex h-10 items-center px-2 text-xl font-extrabold tracking-tight text-black"
          >
            <span className="shrink-0">
              f<span className="text-red-600">.</span>
            </span>
          </Link>

          {/* Menu Navigasi */}
          <nav className="flex flex-col gap-4 [@media(min-height:780px)]:gap-4">
            {navItems.map((item) => {
              const Icon = item.icon;

              if (item.label === "Aktivitas") {
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={handleToggleNotif}
                    aria-label={item.label}
                    className="flex w-full items-center gap-4 rounded-xl p-2.5 text-black transition-colors hover:bg-neutral-100"
                  >
                    <div className="relative shrink-0">
                      <Icon
                        className="h-6 w-6"
                        fill={isNotifOpen ? "currentColor" : "none"}
                        strokeWidth={2}
                      />
                      {hasUnreadNotif && !isNotifOpen && (
                        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-600" />
                      )}
                    </div>
                    <span
                      className={`whitespace-nowrap text-[15px] ${
                        isNotifOpen ? "font-bold" : "font-medium"
                      } ${labelClasses}`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              }

              const isActive = !isNotifOpen && pathname === item.href;
              const isMessages = item.label === "Pesan";

              return (
                <Link
                  key={item.label}
                  href={item.href!}
                  onClick={() => {
                    setIsNotifOpen(false);
                    setIsProfileOpen(false);
                  }}
                  aria-label={item.label}
                  className="flex w-full items-center gap-4 rounded-xl p-2.5 text-black transition-colors hover:bg-neutral-100"
                >
                  <div className="relative shrink-0">
                    <Icon
                      className="h-6 w-6"
                      fill={isActive ? "currentColor" : "none"}
                      strokeWidth={2}
                    />
                    {isMessages && unreadMessages > 0 && (
                      <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
                        {unreadMessages > 99 ? "99+" : unreadMessages}
                      </span>
                    )}
                  </div>
                  <span
                    className={`whitespace-nowrap text-[15px] ${
                      isActive ? "font-bold" : "font-medium"
                    } ${labelClasses}`}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}

            {/* Menu Profile + Popover */}
            <div ref={desktopProfileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsNotifOpen(false);
                  setIsProfileOpen((prev) => !prev);
                }}
                aria-label="Profile"
                className={`flex w-full items-center gap-4 rounded-xl p-2.5 text-black transition-colors hover:bg-neutral-100 ${
                  isProfileOpen ? "bg-neutral-100" : ""
                }`}
              >
                <div
                  className={`shrink-0 rounded-full ${
                    isProfileOpen ? "ring-2 ring-black" : ""
                  }`}
                >
                  {renderAvatar("h-6 w-6", "mt-1 h-5 w-5")}
                </div>
                <span
                  className={`whitespace-nowrap text-[15px] ${
                    isProfileOpen ? "font-bold" : "font-medium"
                  } ${labelClasses}`}
                >
                  {profile?.username || "Profile"}
                </span>
              </button>

              {isProfileOpen && (
                <div className="fixed bottom-16 left-20 z-[60] w-56 overflow-hidden rounded-2xl border border-neutral-200 bg-white py-2 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
                  <Link
                    href={profileHref}
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center gap-2.5 border-b border-neutral-100 px-4 py-2.5 transition hover:bg-neutral-50"
                  >
                    {renderAvatar("h-9 w-9", "mt-1 h-7 w-7")}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-black">
                        {displayName}
                      </p>
                      <p className="truncate text-xs text-neutral-500">
                        {displayUsername}
                      </p>
                    </div>
                  </Link>

                  <Link
                    href="/profile/edit"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
                  >
                    <Pencil className="h-4 w-4" strokeWidth={2} />
                    <span>Edit Profil</span>
                  </Link>

                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileOpen(false);
                          setAddModalMode("user");
                        }}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
                      >
                        <UserPlus className="h-4 w-4" />
                        <span>Tambah User</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileOpen(false);
                          setAddModalMode("admin");
                        }}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
                      >
                        <ShieldPlus className="h-4 w-4" />
                        <span>Tambah Admin</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={2} />
                    <span>Keluar (Logout)</span>
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Tombol Tambah Postingan */}
        <div className="shrink-0 pt-1">
          <button
            type="button"
            onClick={handleOpenCreate}
            aria-label="Buat Postingan"
            className="flex w-full items-center gap-3.5 rounded-xl p-1.5 text-black transition-colors hover:bg-neutral-100"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black text-white">
              <Plus className="h-5 w-5" strokeWidth={2.5} />
            </div>
            <span
              className={`whitespace-nowrap text-[15px] font-medium ${labelClasses}`}
            >
              Buat
            </span>
          </button>
        </div>
      </aside>

      {/* Floating Tombol Messages Khusus Mobile (Pojok Kanan Bawah) */}
      {pathname !== "/messages" && !isNotifOpen && (
        <Link
          href="/messages"
          onClick={() => {
            setIsNotifOpen(false);
            setIsProfileOpen(false);
          }}
          aria-label="Messages"
          className="fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-black shadow-[0_4px_20px_rgba(0,0,0,0.12)] transition active:scale-95 sm:hidden"
        >
          <div className="relative shrink-0">
            <Send className="h-5 w-5" strokeWidth={2} />
            {unreadMessages > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
                {unreadMessages > 99 ? "99+" : unreadMessages}
              </span>
            )}
          </div>
          <span className="text-sm font-bold">Messages</span>
        </Link>
      )}

      {/* Bottom Navbar Khusus Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-neutral-100 bg-white px-2 py-3 sm:hidden">
        <Link
          href="/"
          onClick={() => {
            setIsNotifOpen(false);
            setIsProfileOpen(false);
          }}
          aria-label="Beranda"
          className="p-2 text-black"
        >
          <Home
            className="h-6 w-6"
            fill={!isNotifOpen && pathname === "/" ? "currentColor" : "none"}
            strokeWidth={2}
          />
        </Link>
        <Link
          href="/reels"
          onClick={() => {
            setIsNotifOpen(false);
            setIsProfileOpen(false);
          }}
          aria-label="Reels"
          className="p-2 text-black"
        >
          <Clapperboard
            className="h-6 w-6"
            fill={
              !isNotifOpen && pathname === "/reels" ? "currentColor" : "none"
            }
            strokeWidth={2}
          />
        </Link>
        <button
          type="button"
          onClick={handleOpenCreate}
          aria-label="Buat Postingan"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-white"
        >
          <Plus className="h-5 w-5" strokeWidth={2.5} />
        </button>
        <button
          type="button"
          onClick={handleToggleNotif}
          aria-label="Aktivitas"
          className="p-2 text-black"
        >
          <div className="relative">
            <Heart
              className="h-6 w-6"
              fill={isNotifOpen ? "currentColor" : "none"}
              strokeWidth={2}
            />
            {hasUnreadNotif && !isNotifOpen && (
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-600" />
            )}
          </div>
        </button>

        {/* Menu Profile Mobile */}
        <div ref={mobileProfileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setIsNotifOpen(false);
              setIsProfileOpen((prev) => !prev);
            }}
            aria-label="Profile"
            className="p-2"
          >
            <div
              className={`shrink-0 rounded-full ${
                isProfileOpen ? "ring-2 ring-black" : ""
              }`}
            >
              {renderAvatar("h-7 w-7", "mt-1 h-6 w-6")}
            </div>
          </button>

          {isProfileOpen && (
            <div className="absolute bottom-14 right-0 z-50 w-52 overflow-hidden rounded-2xl border border-neutral-200 bg-white py-2 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
              <Link
                href={profileHref}
                onClick={() => setIsProfileOpen(false)}
                className="block border-b border-neutral-100 px-4 py-2 transition hover:bg-neutral-50"
              >
                <p className="truncate text-sm font-bold text-black">
                  {displayName}
                </p>
                <p className="truncate text-xs text-neutral-500">
                  {displayUsername}
                </p>
              </Link>
              <Link
                href="/profile/edit"
                onClick={() => setIsProfileOpen(false)}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
              >
                <Pencil className="h-4 w-4" strokeWidth={2} />
                <span>Edit Profil</span>
              </Link>

              {isAdmin && (
                <>
                  <Link
                    href="/family"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
                  >
                    <UserPlus className="h-4 w-4" strokeWidth={2} />
                    <span>Tambah User</span>
                  </Link>
                  <Link
                    href="/admin/families"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-black transition hover:bg-neutral-100"
                  >
                    <ShieldPlus className="h-4 w-4" strokeWidth={2} />
                    <span>Tambah Admin</span>
                  </Link>
                </>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" strokeWidth={2} />
                <span>Keluar (Logout)</span>
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Modal / Drawer Notifikasi */}
      <NotificationsDrawer
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
      />

      <CreatePostModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />

      {isAdmin && (
        <AddMemberModal
          isOpen={addModalMode !== null}
          mode={addModalMode ?? "user"}
          onClose={() => setAddModalMode(null)}
        />
      )}
    </>
  );
}