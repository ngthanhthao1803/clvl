"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  CalendarCheck2,
  MapPin,
  Plus,
  UserRound,
  Crown,
  Bookmark,
  MessageSquarePlus,
} from "lucide-react";
import { notificationsApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useSavedSessionsStore } from "@/stores/saved-sessions-store";
import { useFeedbackStore } from "@/stores/feedback-store";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function Navbar() {
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const savedCount = useSavedSessionsStore((state) => state.savedIds.length);
  const openFeedback = useFeedbackStore((state) => state.open);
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
  const currentSavedCount = mounted ? savedCount : 0;

  const isHome = pathname === "/";
  const isMySessions = pathname === "/my-sessions";
  const isCreate = pathname === "/sessions/create";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-3 sm:px-6 lg:px-8">
        {/* Left: Brand & Primary Navigation */}
        <div className="flex items-center gap-6">
          <BrandLogo size="md" href="/" />

          <nav className="hidden lg:flex items-center gap-1 border-l border-slate-200 pl-5 dark:border-slate-800">
            <Link
              href="/"
              className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-[13px] font-medium transition-colors ${
                isHome
                  ? "bg-slate-100 text-slate-900 font-semibold dark:bg-slate-800 dark:text-slate-100"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <span>Tìm kèo</span>
            </Link>

            <Link
              href="/my-sessions"
              className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-[13px] font-medium transition-colors ${
                isMySessions
                  ? "bg-slate-100 text-slate-900 font-semibold dark:bg-slate-800 dark:text-slate-100"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <CalendarCheck2 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <span>Kèo của tôi</span>
            </Link>

            <Link
              href="/?tab=map"
              className="inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/70 transition-colors"
            >
              <MapPin className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <span>Bản đồ sân</span>
            </Link>
          </nav>
        </div>

        {/* Right: Desktop Actions */}
        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/sessions/create"
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-semibold transition-colors ${
              isCreate
                ? "bg-emerald-800 text-white dark:bg-emerald-700"
                : "bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            }`}
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Tạo buổi chơi</span>
          </Link>

          <ThemeToggle />

          <button
            type="button"
            onClick={() => openFeedback("feature")}
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-slate-300 bg-white text-slate-600 transition-colors hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
            title="Gửi góp ý cho Admin"
            aria-label="Gửi góp ý cho Admin"
          >
            <MessageSquarePlus className="h-4 w-4" />
          </button>

          <Link
            href="/?chip=saved"
            suppressHydrationWarning
            className="relative flex h-8 w-8 items-center justify-center rounded-sm border border-slate-300 bg-white text-slate-600 transition-colors hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
            title="Kèo đã lưu"
          >
            <Bookmark
              className={`h-4 w-4 ${
                currentSavedCount > 0 ? "text-amber-600 fill-amber-500 dark:text-amber-400 dark:fill-amber-400" : ""
              }`}
            />
            {currentSavedCount > 0 ? (
              <span
                suppressHydrationWarning
                className="absolute -right-1.5 -top-1.5 min-w-4 h-4 rounded-sm bg-amber-500 px-1 text-[9px] font-bold leading-none text-white flex items-center justify-center tabular-nums"
              >
                {currentSavedCount > 99 ? "99+" : currentSavedCount}
              </span>
            ) : null}
          </Link>

          <Link
            href="/notifications"
            suppressHydrationWarning
            className="relative flex h-8 w-8 items-center justify-center rounded-sm border border-slate-300 bg-white text-slate-600 transition-colors hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
            title="Thông báo"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 ? (
              <span
                suppressHydrationWarning
                className="absolute -right-1.5 -top-1.5 min-w-4 h-4 rounded-sm bg-rose-600 px-1 text-[9px] font-bold leading-none text-white flex items-center justify-center tabular-nums"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            ) : null}
          </Link>

          {currentUser ? (
            <div suppressHydrationWarning className="flex items-center gap-2 ml-1">
              {(currentUser.role === "admin" ||
                currentUser.role === "superadmin") && (
                <Link
                  href={"/admin" as any}
                  className="inline-flex items-center gap-1 rounded-sm border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60 transition-colors"
                  title="Trang quản trị"
                >
                  <Crown className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Quản trị</span>
                </Link>
              )}

              <Link
                href={`/profile/${currentUser.id}`}
                className="flex items-center gap-2 rounded-sm border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800 transition-colors"
              >
                {currentUser.avatar ||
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
                    className="h-6 w-6 rounded-sm object-cover border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="flex h-6 w-6 items-center justify-center rounded-sm bg-slate-800 dark:bg-slate-700 text-[11px] font-bold text-white">
                    {(currentUser.name?.[0] || "U").toUpperCase()}
                  </div>
                )}
                <span className="max-w-[120px] truncate">{currentUser.name}</span>
              </Link>
            </div>
          ) : (
            <Link
              href="/login"
              suppressHydrationWarning
              className="ml-1 inline-flex items-center gap-1.5 rounded-sm bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white transition-colors"
            >
              <UserRound className="h-3.5 w-3.5" />
              <span>Đăng nhập</span>
            </Link>
          )}
        </div>

        {/* Mobile Right Quick Actions */}
        <div suppressHydrationWarning className="flex items-center gap-1.5 md:hidden">
          {currentUser &&
            (currentUser.role === "admin" ||
              currentUser.role === "superadmin") && (
              <Link
                href={"/admin" as any}
                className="inline-flex items-center gap-1 rounded-sm border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-300"
                title="Trang quản trị"
              >
                <Crown className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                <span>Admin</span>
              </Link>
            )}

          <ThemeToggle />

          <button
            type="button"
            onClick={() => openFeedback("feature")}
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-slate-300 bg-white text-slate-600 transition-colors hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
            title="Gửi góp ý cho Admin"
            aria-label="Gửi góp ý cho Admin"
          >
            <MessageSquarePlus className="h-4 w-4" />
          </button>

          <Link
            href="/?chip=saved"
            suppressHydrationWarning
            className="relative flex h-8 w-8 items-center justify-center rounded-sm border border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            title="Kèo đã lưu"
          >
            <Bookmark
              className={`h-4 w-4 ${
                currentSavedCount > 0
                  ? "text-amber-600 fill-amber-500 dark:text-amber-400 dark:fill-amber-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            />
            {currentSavedCount > 0 && (
              <span
                suppressHydrationWarning
                className="absolute -right-1 -top-1 min-w-3.5 h-3.5 rounded-sm bg-amber-500 px-1 text-[8.5px] font-bold leading-none text-white flex items-center justify-center tabular-nums"
              >
                {currentSavedCount}
              </span>
            )}
          </Link>

          <Link
            href="/?tab=map"
            className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            title="Xem bản đồ sân cầu lông"
          >
            <MapPin className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>Bản đồ</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
