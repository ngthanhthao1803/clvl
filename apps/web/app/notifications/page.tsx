"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  CheckCircle2,
  Compass,
  Mail,
  MapPin,
  MessageCircle,
  ShieldAlert,
  Star,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { notificationsApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

type NotificationItem = {
  _id: string;
  type: string;
  title: string;
  message: string;
  createdAt: string;
  readAt?: string | null;
  actor?: {
    _id?: string;
    name?: string;
    avatar?: string;
    skillLevel?: string;
  } | null;
  session?:
    | {
        _id?: string;
        id?: string;
        title?: string;
        venueName?: string;
        datetime?: string;
      }
    | string
    | null;
  venue?: {
    _id?: string;
    id?: string;
    name?: string;
    address?: string;
  } | null;
  meta?: Record<string, unknown>;
};

type FilterTab = "all" | "unread" | "sessions" | "others";

const SESSION_NOTIFICATION_TYPES = [
  "session_join_request",
  "session_join_approved",
  "session_join_rejected",
  "session_joined",
  "session_invited",
  "session_cancelled",
];

function formatRelativeTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "";
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffSec = Math.max(0, Math.floor(diffMs / 1000));
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMin < 1) return "Vừa xong";
    if (diffMin < 60) return `${diffMin}p trước`;
    if (diffHours < 24) return `${diffHours}h trước`;
    if (diffDays === 1) return "Hôm qua";
    if (diffDays < 7) return `${diffDays} ngày trước`;

    const day = `${d.getDate()}`.padStart(2, "0");
    const month = `${d.getMonth() + 1}`.padStart(2, "0");
    return `${day}/${month}`;
  } catch {
    return "";
  }
}

function getNotificationConfig(type: string) {
  switch (type) {
    case "session_join_request":
      return {
        label: "Yêu cầu tham gia",
        icon: UserPlus,
        bgColor: "bg-amber-100 dark:bg-amber-950/75",
        textColor: "text-amber-700 dark:text-amber-400",
        badgeColor: "bg-amber-50 dark:bg-amber-950/55 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70",
        actionText: "Duyệt ngay",
      };
    case "session_join_approved":
      return {
        label: "Đã được duyệt",
        icon: CheckCircle2,
        bgColor: "bg-emerald-100 dark:bg-emerald-950/75",
        textColor: "text-emerald-700 dark:text-emerald-400",
        badgeColor: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70",
        actionText: "Mở thẻ vé",
      };
    case "session_join_rejected":
      return {
        label: "Từ chối tham gia",
        icon: XCircle,
        bgColor: "bg-rose-100 dark:bg-rose-950/75",
        textColor: "text-rose-700 dark:text-rose-300",
        badgeColor: "bg-rose-50 dark:bg-rose-950/55 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/70",
        actionText: "Xem chi tiết",
      };
    case "session_joined":
      return {
        label: "Thành viên mới",
        icon: Users,
        bgColor: "bg-teal-100 dark:bg-teal-950/75",
        textColor: "text-teal-700 dark:text-teal-400",
        badgeColor: "bg-teal-50 dark:bg-teal-950/55 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/70",
        actionText: "Xem danh sách",
      };
    case "session_invited":
      return {
        label: "Lời mời ghép sân",
        icon: Mail,
        bgColor: "bg-sky-100 dark:bg-sky-950/75",
        textColor: "text-sky-700 dark:text-sky-400",
        badgeColor: "bg-sky-50 dark:bg-sky-950/55 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800/70",
        actionText: "Xem lời mời",
      };
    case "session_cancelled":
      return {
        label: "Kèo đã hủy",
        icon: AlertTriangle,
        bgColor: "bg-rose-100 dark:bg-rose-950/75",
        textColor: "text-rose-700 dark:text-rose-300",
        badgeColor: "bg-rose-50 dark:bg-rose-950/55 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/70",
        actionText: "Xem thông tin",
      };
    case "chat_message":
      return {
        label: "Tin nhắn mới",
        icon: MessageCircle,
        bgColor: "bg-indigo-100 dark:bg-indigo-950/75",
        textColor: "text-indigo-700 dark:text-indigo-400",
        badgeColor: "bg-indigo-50 dark:bg-indigo-950/55 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/70",
        actionText: "Trả lời",
      };
    case "rating_received":
      return {
        label: "Điểm uy tín",
        icon: Star,
        bgColor: "bg-amber-100 dark:bg-amber-950/75",
        textColor: "text-amber-700 dark:text-amber-400",
        badgeColor: "bg-amber-50 dark:bg-amber-950/55 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70",
        actionText: "Xem hồ sơ",
      };
    case "system":
    default:
      return {
        label: "Hệ thống",
        icon: ShieldAlert,
        bgColor: "bg-slate-100 dark:bg-slate-800",
        textColor: "text-slate-700 dark:text-slate-300",
        badgeColor: "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700",
        actionText: "Chi tiết",
      };
  }
}

export default function NotificationsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const response = await notificationsApi.listNotifications();
      return response.data.data.notifications as NotificationItem[];
    },
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.deleteNotification(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notifications", "unread-count"] });
    },
  });

  const notifications = notificationsQuery.data ?? [];
  const unreadCount = notifications.filter((n) => !n.readAt).length;
  const sessionsNotifCount = notifications.filter((n) =>
    SESSION_NOTIFICATION_TYPES.includes(n.type),
  ).length;
  const othersNotifCount = notifications.length - sessionsNotifCount;

  const filteredNotifications = useMemo(() => {
    switch (activeTab) {
      case "unread":
        return notifications.filter((n) => !n.readAt);
      case "sessions":
        return notifications.filter((n) =>
          SESSION_NOTIFICATION_TYPES.includes(n.type),
        );
      case "others":
        return notifications.filter(
          (n) => !SESSION_NOTIFICATION_TYPES.includes(n.type),
        );
      case "all":
      default:
        return notifications;
    }
  }, [notifications, activeTab]);

  const handleNotificationClick = async (notification: NotificationItem) => {
    if (!notification.readAt) {
      markReadMutation.mutate(notification._id);
    }

    const sessionObj =
      notification.session && typeof notification.session !== "string"
        ? notification.session
        : null;
    const sessionId = sessionObj?._id ?? sessionObj?.id;

    if (sessionId) {
      if (notification.type === "session_join_request") {
        router.push(`/sessions/${sessionId}#join-requests` as any);
      } else if (notification.type === "chat_message") {
        router.push(`/chat/${sessionId}` as any);
      } else {
        router.push(`/sessions/${sessionId}` as any);
      }
      return;
    }

    if (notification.type === "rating_received") {
      router.push(
        user ? (`/profile/${user.id}` as any) : ("/explore" as any),
      );
      return;
    }
  };

  const tabs: Array<{
    key: FilterTab;
    label: string;
    count: number;
    highlight?: boolean;
  }> = [
    { key: "all", label: "Tất cả", count: notifications.length },
    {
      key: "unread",
      label: "Chưa đọc",
      count: unreadCount,
      highlight: unreadCount > 0,
    },
    { key: "sessions", label: "Kèo đấu", count: sessionsNotifCount },
    { key: "others", label: "Khác", count: othersNotifCount },
  ];

  return (
    <RequireAuth>
      <div className="mx-auto max-w-3xl space-y-3 pb-16 animate-fadeUp">
        {/* 1. Compact Header Bar */}
        <div className="flex items-center justify-between gap-3 rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                  Thông báo
                </h1>
                {unreadCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-emerald-600 px-2 py-0.2 text-[10px] font-black text-white">
                    {unreadCount} mới
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Cập nhật duyệt kèo, đặt cọc và tin nhắn sân cầu
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={unreadCount === 0 || markAllReadMutation.isPending}
            onClick={() => markAllReadMutation.mutate()}
            className="shrink-0 inline-flex items-center gap-1 rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 transition hover:bg-emerald-50 dark:hover:bg-emerald-950/70 hover:text-emerald-700 dark:hover:text-emerald-400 hover:border-emerald-200 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <CheckCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Đọc tất cả</span>
          </button>
        </div>

        {/* 2. 4-Column Segmented Control (Matching /my-sessions) */}
        <div className="grid grid-cols-4 gap-1 rounded-sm border border-slate-200/80 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-800/90 p-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center justify-center gap-1 rounded-sm py-2 px-1.5 text-xs font-bold transition-all ${
                  isActive
                    ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs ring-1 ring-slate-200/70 dark:ring-slate-700"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
              >
                <span className="truncate">{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[9.5px] font-black ${
                      isActive
                        ? "bg-emerald-100 dark:bg-emerald-950/75 text-emerald-800 dark:text-emerald-300"
                        : tab.highlight
                          ? "bg-rose-500 text-white"
                          : "bg-slate-200/80 dark:bg-slate-700/80 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 3. Notifications List */}
        <div className="space-y-2">
          {notificationsQuery.isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 rounded-sm border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-xs animate-pulse"
                >
                  <div className="h-10 w-10 shrink-0 rounded-sm bg-slate-200 dark:bg-slate-700" />
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-slate-700" />
                      <div className="h-3 w-12 rounded bg-slate-100 dark:bg-slate-800" />
                    </div>
                    <div className="h-3 w-3/4 rounded bg-slate-100 dark:bg-slate-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="rounded-sm border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-xs">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-sm bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                {activeTab === "unread" ? (
                  <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                ) : (
                  <BellOff className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                )}
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                {activeTab === "unread"
                  ? "Bạn đã xem hết mọi thông báo!"
                  : "Chưa có thông báo nào trong mục này"}
              </h3>
              <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                {activeTab === "unread"
                  ? "Không còn yêu cầu duyệt kèo hay tin nhắn nào bị bỏ lỡ."
                  : "Khi có người đăng ký kèo, gửi lời mời hoặc nhắn tin, thông báo sẽ hiển thị ngay tại đây."}
              </p>
              {activeTab === "all" && (
                <div className="mt-4">
                  <Link
                    href="/explore"
                    className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>Tìm kèo cầu lông ngay</span>
                  </Link>
                </div>
              )}
            </div>
          ) : (
            filteredNotifications.map((notification) => {
              const config = getNotificationConfig(notification.type);
              const Icon = config.icon;
              const isUnread = !notification.readAt;
              const sessionObj =
                notification.session &&
                typeof notification.session !== "string"
                  ? notification.session
                  : null;
              const sessionId = sessionObj?._id ?? sessionObj?.id;

              return (
                <article
                  key={notification._id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`group relative flex items-start gap-3 rounded-sm border p-3 transition-all cursor-pointer sm:p-3.5 ${
                    isUnread
                      ? "border-emerald-300/90 dark:border-emerald-700/80 bg-emerald-50/25 dark:bg-emerald-950/40 shadow-xs"
                      : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-slate-50/40 dark:hover:bg-slate-800/60"
                  }`}
                >
                  {isUnread && (
                    <span className="absolute left-1 top-1/2 -translate-y-1/2 h-7 w-1 rounded-full bg-emerald-500" />
                  )}

                  {/* Actor Avatar or Type Icon */}
                  <div className="relative shrink-0">
                    {notification.actor?.avatar ? (
                      <div className="relative h-10 w-10">
                        <img
                          src={notification.actor.avatar}
                          alt={notification.actor.name || "User"}
                          className="h-full w-full rounded-sm object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                        />
                        <div
                          className={`absolute -bottom-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-sm border border-white ${config.bgColor} ${config.textColor}`}
                        >
                          <Icon className="h-2.5 w-2.5" />
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-sm ${config.bgColor} ${config.textColor}`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`inline-flex items-center rounded-sm border px-1.5 py-0.2 text-[9.5px] font-bold ${config.badgeColor}`}
                        >
                          {config.label}
                        </span>
                        {sessionObj && (
                          <span className="inline-flex items-center gap-1 truncate rounded-sm bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 text-[10px] font-semibold text-slate-600 dark:text-slate-400 max-w-[150px] sm:max-w-[240px]">
                            <MapPin className="h-2.5 w-2.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span className="truncate">
                              {sessionObj.venueName ||
                                sessionObj.title ||
                                "Kèo cầu lông"}
                            </span>
                          </span>
                        )}
                      </div>

                      <span
                        suppressHydrationWarning
                        className="shrink-0 text-[10px] font-semibold text-slate-400 dark:text-slate-500"
                      >
                        {mounted
                          ? formatRelativeTime(notification.createdAt)
                          : ""}
                      </span>
                    </div>

                    <h2
                      className={`mt-1 text-xs sm:text-[13px] font-bold leading-snug ${
                        isUnread ? "text-slate-900 dark:text-slate-100" : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {notification.title}
                    </h2>

                    <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {notification.message}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      {sessionId || notification.type === "rating_received" ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 group-hover:text-emerald-800">
                          <span>{config.actionText}</span>
                          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      ) : (
                        <span />
                      )}

                      <div className="flex items-center gap-1">
                        {isUnread && (
                          <button
                            type="button"
                            title="Đánh dấu đã đọc"
                            onClick={(e) => {
                              e.stopPropagation();
                              markReadMutation.mutate(notification._id);
                            }}
                            className="flex h-6 w-6 items-center justify-center rounded-sm text-slate-400 dark:text-slate-500 transition hover:bg-emerald-50 dark:hover:bg-emerald-950/70 hover:text-emerald-600"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Xóa thông báo"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteMutation.mutate(notification._id);
                          }}
                          className="flex h-6 w-6 items-center justify-center rounded-sm text-slate-400 dark:text-slate-500 transition hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </RequireAuth>
  );
}
