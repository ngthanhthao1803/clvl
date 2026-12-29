"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Bell, CalendarCheck2, Home, Plus, UserRound } from "lucide-react";
import { notificationsApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

export function BottomNavigation() {
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const unreadCountQuery = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: async () => {
      const response = await notificationsApi.getUnreadCount();
      return response.data.data.unreadCount as number;
    },
    enabled: Boolean(user && mounted),
    staleTime: 30_000,
  });
  const unreadCount = mounted ? (unreadCountQuery.data ?? 0) : 0;
  const currentUser = mounted ? user : null;

  const isHome = pathname === "/";
  const isMySessions = pathname.startsWith("/my-sessions");
  const isCreate = pathname.startsWith("/sessions/create");
  const isNotifications = pathname.startsWith("/notifications");
  const isProfile = pathname.startsWith("/profile") || pathname === "/login";

  const isSessionDetail =
    pathname.startsWith("/sessions/") && !pathname.startsWith("/sessions/create");
  const isChatRoom = pathname.startsWith("/chat/");

  if (isSessionDetail || isChatRoom) {
    return null;
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-2 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] dark:border-slate-800 dark:bg-slate-900 md:hidden">
      <div className="mx-auto grid max-w-md grid-cols-5 items-center">
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 py-1 text-center transition-colors ${
            isHome
              ? "text-emerald-700 font-semibold dark:text-emerald-400"
              : "text-slate-500 hover:text-slate-800 font-medium dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <Home className="h-[18px] w-[18px]" />
          <span className="text-[10px]">Trang chủ</span>
        </Link>

        <Link
          href="/my-sessions"
          className={`flex flex-col items-center gap-0.5 py-1 text-center transition-colors ${
            isMySessions
              ? "text-emerald-700 font-semibold dark:text-emerald-400"
              : "text-slate-500 hover:text-slate-800 font-medium dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <CalendarCheck2 className="h-[18px] w-[18px]" />
          <span className="text-[10px]">Kèo của tôi</span>
        </Link>

        <Link
          href="/sessions/create"
          className="flex flex-col items-center justify-center py-0.5"
          title="Tạo buổi chơi mới"
        >
          <div
            className={`flex h-9 w-11 items-center justify-center rounded-sm text-white transition-colors ${
              isCreate
                ? "bg-emerald-800 dark:bg-emerald-700"
                : "bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            }`}
          >
            <Plus className="h-5 w-5 stroke-[2.5]" />
          </div>
        </Link>

        <Link
          href="/notifications"
          className={`relative flex flex-col items-center gap-0.5 py-1 text-center transition-colors ${
            isNotifications
              ? "text-emerald-700 font-semibold dark:text-emerald-400"
              : "text-slate-500 hover:text-slate-800 font-medium dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <div className="relative inline-flex">
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 ? (
              <span className="absolute -right-2 -top-1.5 min-w-4 h-4 rounded-sm bg-rose-600 px-1 text-[9px] font-bold leading-none text-white flex items-center justify-center tabular-nums">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            ) : null}
          </div>
          <span className="text-[10px]">Thông báo</span>
        </Link>

        <Link
          href={(currentUser ? `/profile/${currentUser.id}` : "/login") as any}
          suppressHydrationWarning
          className={`flex flex-col items-center gap-0.5 py-1 text-center transition-colors ${
            isProfile
              ? "text-emerald-700 font-semibold dark:text-emerald-400"
              : "text-slate-500 hover:text-slate-800 font-medium dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          {currentUser ? (
            currentUser.avatar ||
            (currentUser.gender === "female"
              ? "/images/avatars/warrior-female.jpg"
              : currentUser.gender === "male"
                ? "/images/avatars/warrior-male.jpg"
                : "") ? (
              <img
                src={
                  currentUser.avatar ||
                  (currentUser.gender === "female"
                    ? "/images/avatars/warrior-female.jpg"
                    : "/images/avatars/warrior-male.jpg")
                }
                alt={currentUser.name}
                className={`h-[18px] w-[18px] rounded object-cover ${
                  isProfile ? "ring-1 ring-emerald-700" : ""
                }`}
              />
            ) : (
              <div className="flex h-[18px] w-[18px] items-center justify-center rounded bg-slate-800 text-[9px] font-bold text-white">
                {(currentUser.name?.[0] || "U").toUpperCase()}
              </div>
            )
          ) : (
            <UserRound className="h-[18px] w-[18px]" />
          )}
          <span className="text-[10px]">
            {currentUser ? "Cá nhân" : "Đăng nhập"}
          </span>
        </Link>
      </div>
    </nav>
  );
}
