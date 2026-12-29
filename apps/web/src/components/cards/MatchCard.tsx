"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import {
  MapPin,
  Clock,
  Users,
  ShieldCheck,
  ArrowRight,
  Bookmark,
  Share2,
} from "lucide-react";
import { SkillBadge } from "@/components/ui/SkillBadge";
import {
  DEFAULT_BADMINTON_COVER,
  resolveCoverImage,
} from "@/lib/badminton-covers";
import { useSavedSessionsStore } from "@/stores/saved-sessions-store";
import { shareSession } from "@/lib/share";
import { toast } from "@/stores/toast-store";

export type MatchCardProps = {
  session: {
    id?: string;
    _id?: string;
    slug?: string;
    title: string;
    venueName: string;
    district?: string;
    city?: string;
    datetime: string;
    currentPlayers?: number;
    currentPlayersCount?: number;
    maxPlayers: number;
    skillRequirement?: string | string[];
    skillRequirements?: string[];
    matchType: string;
    price: number;
    hasGenderPricing?: boolean;
    priceFemale?: number;
    status?: string;
    courtNumber?: string | number;
    duration?: number;
    shuttlecock?: string;
    depositRequired?: boolean;
    depositAmount?: number;
    latitude?: number;
    longitude?: number;
    googleMapsUrl?: string;
    coverImage?: string;
    imageUrl?: string;
    image?: string;
    host?: {
      id?: string;
      _id?: string;
      name?: string;
      avatar?: string;
      gender?: string;
      reputation?: number;
      isVerifiedHost?: boolean;
    };
    players?: Array<{
      status?: string;
      user?: {
        _id?: string;
        id?: string;
        name?: string;
        avatar?: string;
        gender?: string;
      };
    }>;
    venue?: {
      name?: string;
      address?: string;
      district?: string;
      googleMapsUrl?: string;
    };
    notes?: string;
  };
  layout?: "horizontal" | "grid" | "auto";
  className?: string;
};

function formatMatchType(type?: string): string {
  if (!type) return "Giao lưu";
  const lower = type.toLowerCase().replace(/[-_]/g, " ");
  if (lower.includes("mixed")) return "Đôi Nam Nữ";
  if (lower.includes("doubles") || lower.includes("đôi")) return "Đôi";
  if (lower.includes("singles") || lower.includes("đơn")) return "Đơn";
  return type;
}

function formatDurationShort(mins?: number): string {
  if (!mins || mins <= 0) return "";
  const hours = mins / 60;
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

export type TimeStatus = {
  time: string;
  date: string;
  dateLabel: string;
  isTonight: boolean;
  isToday: boolean;
  isTomorrow: boolean;
  isPast: boolean;
  isLive: boolean;
  isStartingSoon: boolean;
  statusText: string;
  badgeStyle: {
    bg: string;
    text: string;
    border: string;
  };
};

function parseDateTime(datetimeStr?: string, durationMinutes = 120): TimeStatus {
  const defaultStatus: TimeStatus = {
    time: "--:--",
    date: "Chưa định",
    dateLabel: "Chưa định",
    isTonight: false,
    isToday: false,
    isTomorrow: false,
    isPast: false,
    isLive: false,
    isStartingSoon: false,
    statusText: "",
    badgeStyle: {
      bg: "bg-emerald-50 dark:bg-emerald-950/60",
      text: "text-emerald-800 dark:text-emerald-300",
      border: "border-emerald-200/70 dark:border-emerald-800/70",
    },
  };

  if (!datetimeStr) return defaultStatus;

  const d = new Date(datetimeStr);
  if (isNaN(d.getTime())) {
    const isTonight = datetimeStr.toLowerCase().includes("tối");
    return {
      ...defaultStatus,
      time: datetimeStr,
      date: isTonight ? "Tối nay" : "Sắp tới",
      dateLabel: isTonight ? "Tối nay" : "Sắp tới",
      isTonight,
    };
  }

  const now = new Date();
  const startTime = d.getTime();
  const endTime = startTime + (durationMinutes || 120) * 60 * 1000;
  const nowTime = now.getTime();

  const isPast = nowTime > endTime;
  const isLive = nowTime >= startTime && nowTime <= endTime;
  const diffMs = startTime - nowTime;
  const isStartingSoon = diffMs > 0 && diffMs <= 2 * 60 * 60 * 1000;

  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const targetDayStart = new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
  ).getTime();
  const dayDiff = Math.round(
    (targetDayStart - todayStart) / (1000 * 60 * 60 * 24),
  );

  const isToday = dayDiff === 0;
  const isTomorrow = dayDiff === 1;
  const isTonight = isToday && d.getHours() >= 18;

  const time = d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const formattedDate = d.toLocaleDateString("vi-VN", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });

  let dateLabel = formattedDate;
  let statusText = "";
  let badgeStyle = {
    bg: "bg-emerald-50 dark:bg-emerald-950/60",
    text: "text-emerald-800 dark:text-emerald-300",
    border: "border-emerald-200/70 dark:border-emerald-800/70",
  };

  if (isPast) {
    statusText = "Đã diễn ra";
    dateLabel =
      dayDiff === 0 ? "Hôm nay (Đã qua)" : `${formattedDate} (Đã qua)`;
    badgeStyle = {
      bg: "bg-slate-100 dark:bg-slate-800",
      text: "text-slate-500 dark:text-slate-400",
      border: "border-slate-200 dark:border-slate-700",
    };
  } else if (isLive) {
    statusText = "Đang diễn ra";
    dateLabel = "Đang đánh ngay lúc này";
    badgeStyle = {
      bg: "bg-rose-50 dark:bg-rose-950/60",
      text: "text-rose-700 dark:text-rose-300",
      border: "border-rose-200 dark:border-rose-800/70",
    };
  } else if (isStartingSoon) {
    const minutesLeft = Math.max(1, Math.round(diffMs / (60 * 1000)));
    statusText = `Bắt đầu sau ${minutesLeft} phút`;
    dateLabel = `Sắp đấu (${minutesLeft}p)`;
    badgeStyle = {
      bg: "bg-amber-50 dark:bg-amber-950/60",
      text: "text-amber-800 dark:text-amber-300",
      border: "border-amber-300 dark:border-amber-800/70",
    };
  } else if (isTonight) {
    statusText = "Tối nay";
    dateLabel = "Tối nay";
    badgeStyle = {
      bg: "bg-emerald-100/90 dark:bg-emerald-950/70",
      text: "text-emerald-900 dark:text-emerald-300",
      border: "border-emerald-300 dark:border-emerald-800/80",
    };
  } else if (isToday) {
    statusText = "Hôm nay";
    dateLabel = "Hôm nay";
    badgeStyle = {
      bg: "bg-emerald-100/90 dark:bg-emerald-950/70",
      text: "text-emerald-900 dark:text-emerald-300",
      border: "border-emerald-300 dark:border-emerald-800/80",
    };
  } else if (isTomorrow) {
    statusText = "Ngày mai";
    dateLabel = "Ngày mai";
    badgeStyle = {
      bg: "bg-sky-50 dark:bg-sky-950/60",
      text: "text-sky-800 dark:text-sky-300",
      border: "border-sky-200 dark:border-sky-800/70",
    };
  } else if (dayDiff > 1 && dayDiff <= 6) {
    dateLabel = `${formattedDate} (${dayDiff} ngày tới)`;
  }

  return {
    time,
    date: dateLabel,
    dateLabel,
    isTonight,
    isToday,
    isTomorrow,
    isPast,
    isLive,
    isStartingSoon,
    statusText,
    badgeStyle,
  };
}

const AVATAR_TONES = [
  "bg-emerald-600 text-white",
  "bg-teal-600 text-white",
  "bg-sky-600 text-white",
  "bg-amber-500 text-white",
  "bg-indigo-600 text-white",
];

export function MatchCard({
  session,
  layout = "auto",
  className,
}: MatchCardProps) {
  const sessionId = session.id ?? session._id ?? session.slug ?? "";
  const skillLevel =
    session.skillRequirements ?? session.skillRequirement ?? "TB";

  const timeInfo = parseDateTime(
    session.datetime,
    session.duration || 120,
  );
  const durationLabel = formatDurationShort(session.duration);
  const matchType = formatMatchType(session.matchType);

  const currentCount =
    session.currentPlayers ?? session.currentPlayersCount ?? 0;
  const maxCount = session.maxPlayers || 8;
  const slotsLeft = Math.max(0, maxCount - currentCount);

  // Cover Image resolution
  const rawImage = session.coverImage || session.imageUrl || session.image;
  const initialCover = resolveCoverImage(rawImage, sessionId || session.title);
  const [imageSrc, setImageSrc] = useState(initialCover);

  useEffect(() => {
    setImageSrc(initialCover);
  }, [initialCover]);

  // Saved / Bookmark & Share logic
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const rawIsSaved = useSavedSessionsStore((s) => s.isSaved(sessionId));
  const isSaved = mounted ? rawIsSaved : false;
  const toggleSave = useSavedSessionsStore((s) => s.toggleSave);

  const handleToggleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const saved = toggleSave(session);
    if (saved) {
      toast.success(
        "Đã lưu kèo vào danh sách!",
        "Bạn có thể xem lại tại tab 'Đã lưu' bất cứ lúc nào.",
      );
    } else {
      toast.info("Đã bỏ lưu kèo");
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await shareSession({
      id: sessionId,
      title: session.title,
      venueName: session.venueName,
      datetime: session.datetime,
      price: session.price,
    });
  };

  // Host Info
  const host = typeof session.host === "object" ? session.host : null;
  const hostName = host?.name || "CLVL Host";
  const hostReputation = host?.reputation ?? 100;
  const isVerifiedHost = Boolean(host?.isVerifiedHost);

  // Build overlapping Avatar Stack (up to 3 circles)
  const joinedRoster = (session.players || []).filter(
    (p) => p.status === "joined" || p.status === "host" || !p.status,
  );
  const avatarItems: Array<{ name: string; avatar?: string; tone: string }> = [];

  if (joinedRoster.length > 0) {
    joinedRoster.slice(0, 3).forEach((p, idx) => {
      const uName = p.user?.name || (idx === 0 ? hostName : `Lông thủ ${idx + 1}`);
      const uAvatar =
        p.user?.avatar ||
        (p.user?.gender === "female"
          ? "/images/avatars/warrior-female.jpg"
          : p.user?.gender === "male"
            ? "/images/avatars/warrior-male.jpg"
            : undefined);
      avatarItems.push({
        name: uName,
        avatar: uAvatar,
        tone: AVATAR_TONES[idx % AVATAR_TONES.length],
      });
    });
  } else if (currentCount > 0) {
    // Fallback when players array isn't populated on list endpoint
    const countToShow = Math.min(3, currentCount);
    const seedLetters = [
      (hostName[0] || "H").toUpperCase(),
      "T",
      "M",
    ];
    for (let i = 0; i < countToShow; i++) {
      avatarItems.push({
        name: i === 0 ? hostName : seedLetters[i],
        avatar: i === 0 ? host?.avatar : undefined,
        tone: AVATAR_TONES[i % AVATAR_TONES.length],
      });
    }
  }

  const extraPlayersCount = Math.max(0, currentCount - avatarItems.length);

  // Status conditions
  const isPastSession = timeInfo.isPast || session.status === "completed";
  const isCancelled = session.status === "cancelled";
  const isFull = slotsLeft === 0 || session.status === "full";
  const isAlmostFull = slotsLeft > 0 && slotsLeft <= 2;

  // Mini badge on image — sharp corners, minimal
  const thumbnailStatusBadge = isCancelled ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center rounded-sm bg-rose-600 px-1.5 py-0.5 text-[9.5px] font-semibold text-white"
    >
      Đã hủy
    </span>
  ) : isPastSession ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center rounded-sm bg-slate-900/90 px-1.5 py-0.5 text-[9.5px] font-medium text-slate-200"
    >
      Đã diễn ra
    </span>
  ) : timeInfo.isLive ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center gap-1 rounded-sm bg-rose-600 px-1.5 py-0.5 text-[9.5px] font-semibold text-white"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-white" />
      Đang diễn ra
    </span>
  ) : timeInfo.isStartingSoon ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center rounded-sm bg-amber-600 px-1.5 py-0.5 text-[9.5px] font-semibold text-white"
    >
      Sắp bắt đầu
    </span>
  ) : isFull ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center rounded-sm bg-slate-900/90 px-1.5 py-0.5 text-[9.5px] font-medium text-slate-200"
    >
      Đã đủ
    </span>
  ) : isAlmostFull ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center rounded-sm bg-amber-600 px-1.5 py-0.5 text-[9.5px] font-semibold text-white"
    >
      Còn {slotsLeft} chỗ
    </span>
  ) : (
    <span
      suppressHydrationWarning
      className="inline-flex items-center rounded-sm bg-emerald-700 px-1.5 py-0.5 text-[9.5px] font-semibold text-white"
    >
      Còn {slotsLeft} chỗ
    </span>
  );

  const renderAvatarStack = (sizeClass = "h-5 w-5 text-[9px]") => (
    <div className="flex items-center -space-x-1 overflow-hidden">
      {avatarItems.map((item, idx) =>
        item.avatar ? (
          <img
            key={idx}
            src={item.avatar}
            alt={item.name}
            title={item.name}
            className={clsx(
              "inline-block rounded-sm object-cover ring-1 ring-white dark:ring-slate-900 shrink-0",
              sizeClass,
            )}
          />
        ) : (
          <span
            key={idx}
            title={item.name}
            className={clsx(
              "inline-flex items-center justify-center rounded-sm font-bold ring-1 ring-white dark:ring-slate-900 shrink-0",
              sizeClass,
              item.tone,
            )}
          >
            {(item.name?.[0] || "U").toUpperCase()}
          </span>
        ),
      )}
      {extraPlayersCount > 0 && (
        <span
          className={clsx(
            "inline-flex items-center justify-center rounded-sm bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-bold ring-1 ring-white dark:ring-slate-900 shrink-0",
            sizeClass,
          )}
        >
          +{extraPlayersCount}
        </span>
      )}
    </div>
  );

  /* -------------------------------------------------------------
   * RENDER: 1. Horizontal Compact Card (Sharp, Decluttered)
   * ------------------------------------------------------------- */
  const renderHorizontal = () => (
    <Link
      href={`/sessions/${sessionId}`}
      suppressHydrationWarning
      className={clsx(
        "group flex items-stretch gap-3 rounded-sm border border-slate-300/90 bg-white p-2.5 transition-colors hover:border-slate-500 dark:border-slate-700/90 dark:bg-slate-900 dark:hover:border-slate-500",
        isPastSession && "opacity-75 hover:opacity-100 bg-slate-50/70 dark:bg-slate-900/70",
        className,
      )}
    >
      {/* Left Thumbnail — Clean, Sharp, Zero Redundant Progress Bar */}
      <div className="relative w-24 sm:w-28 shrink-0 overflow-hidden rounded-sm bg-slate-900 self-stretch min-h-[96px]">
        <img
          src={imageSrc}
          alt={session.title}
          onError={() => setImageSrc(DEFAULT_BADMINTON_COVER)}
          loading="lazy"
          className={clsx(
            "h-full w-full object-cover",
            isPastSession && "grayscale-[35%]",
          )}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25 pointer-events-none" />

        <div className="absolute top-1.5 left-1.5 pointer-events-none">
          <span className="rounded-sm bg-slate-950/80 px-1.5 py-0.5 text-[9.5px] font-semibold text-white leading-none">
            {matchType}
          </span>
        </div>

        <div className="absolute bottom-1.5 left-1.5 pointer-events-none">
          {thumbnailStatusBadge}
        </div>
      </div>

      {/* Right Column */}
      <div className="flex-1 flex flex-col justify-between min-w-0">
        {/* Row 1: Datetime + Actions */}
        <div className="flex items-center justify-between gap-2">
          <div
            suppressHydrationWarning
            className={clsx(
              "inline-flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-sm border leading-tight tabular-nums",
              timeInfo.badgeStyle.bg,
              timeInfo.badgeStyle.text,
              timeInfo.badgeStyle.border,
            )}
          >
            <Clock className="h-3 w-3 shrink-0 opacity-75" />
            <span suppressHydrationWarning>{timeInfo.time}</span>
            {durationLabel && (
              <span className="opacity-70">({durationLabel})</span>
            )}
            <span className="opacity-45">·</span>
            <span suppressHydrationWarning>{timeInfo.date}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {session.depositRequired && (
              <span
                className="inline-flex items-center gap-1 rounded-sm bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 leading-none"
                title="Chuyển khoản cọc VietQR trực tiếp tới Chủ kèo"
              >
                <ShieldCheck className="h-3 w-3 text-emerald-700 dark:text-emerald-400" />
                <span className="hidden sm:inline">Cọc QR</span>
              </span>
            )}

            <button
              type="button"
              suppressHydrationWarning
              onClick={handleShare}
              title="Chia sẻ kèo"
              className="p-1 rounded-sm text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={handleToggleSave}
              title={isSaved ? "Bỏ lưu kèo" : "Lưu kèo"}
              className={clsx(
                "p-1 rounded-sm transition-colors",
                isSaved
                  ? "text-amber-600 bg-amber-50 hover:bg-amber-100 dark:text-amber-400 dark:bg-amber-950/60 dark:hover:bg-amber-900/60"
                  : "text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-100 dark:hover:bg-slate-800",
              )}
            >
              <Bookmark
                className={clsx("h-3.5 w-3.5", isSaved && "fill-amber-500")}
              />
            </button>
          </div>
        </div>

        {/* Row 2: Venue Name + District */}
        <div className="mt-1">
          <h3 className="text-[13.5px] font-semibold text-slate-900 group-hover:text-emerald-800 dark:text-slate-100 dark:group-hover:text-emerald-400 transition-colors line-clamp-1 leading-snug">
            {session.venueName}
            {session.courtNumber ? (
              <span className="font-medium text-slate-500 dark:text-slate-400 text-xs ml-1">
                (Sân {session.courtNumber})
              </span>
            ) : null}
          </h3>
          <p className="flex items-center gap-1 text-[11.5px] text-slate-500 dark:text-slate-400 line-clamp-1 leading-tight mt-0.5">
            <MapPin className="h-3 w-3 text-slate-400 dark:text-slate-500 shrink-0" />
            <span className="truncate font-medium text-slate-600 dark:text-slate-300">
              {session.district ? `${session.district}` : session.city || "TP.HCM"}
            </span>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <span className="truncate text-slate-500 dark:text-slate-400">{session.title}</span>
          </p>
        </div>

        {/* Row 3: Skill Badge + Shuttlecock + Host Info */}
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
          <SkillBadge level={skillLevel} className="text-[10px]" />

          {session.shuttlecock && (
            <span className="rounded-sm border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 leading-none">
              Cầu {session.shuttlecock}
            </span>
          )}

          {hostName && (
            <div className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 truncate max-w-[180px] sm:max-w-none">
              <span>Host:</span>
              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                {hostName}
              </span>
              {hostReputation > 0 && (
                <span className="text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                  · Uy tín {hostReputation}
                </span>
              )}
              {isVerifiedHost && (
                <ShieldCheck className="h-3 w-3 text-emerald-700 dark:text-emerald-400 shrink-0" />
              )}
            </div>
          )}
        </div>

        {/* Row 4: Price + Avatar Stack + Slots (No redundant mini bar) */}
        <div className="mt-2 flex items-center justify-between border-t border-slate-200/80 dark:border-slate-800 pt-2 text-xs gap-2">
          {session.hasGenderPricing && session.priceFemale !== undefined ? (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tabular-nums shrink-0">
              <span className="text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded-sm border border-slate-200 dark:text-slate-200 dark:bg-slate-800 dark:border-slate-700 leading-none">
                Nam {session.price.toLocaleString("vi-VN")}đ
              </span>
              <span className="text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded-sm border border-rose-200 dark:text-rose-300 dark:bg-rose-950/60 dark:border-rose-800/70 leading-none">
                Nữ{" "}
                {session.priceFemale > 0
                  ? `${session.priceFemale.toLocaleString("vi-VN")}đ`
                  : "0đ"}
              </span>
            </div>
          ) : (
            <div className="flex items-baseline gap-1 shrink-0 tabular-nums">
              <span className="text-[13.5px] font-bold text-emerald-700 dark:text-emerald-400 leading-none">
                {session.price > 0
                  ? `${session.price.toLocaleString("vi-VN")}đ`
                  : "Chia sân"}
              </span>
              {session.price > 0 && (
                <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
                  / người
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 min-w-0">
            {renderAvatarStack("h-5 w-5 text-[9px]")}

            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 leading-none tabular-nums">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {currentCount}/{maxCount}
              </span>
              <span
                className={clsx(
                  "hidden sm:inline text-[10.5px] font-medium",
                  isFull
                    ? "text-slate-400 dark:text-slate-500"
                    : isAlmostFull
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-emerald-700 dark:text-emerald-400",
                )}
              >
                · {isFull ? "Đủ" : `Còn ${slotsLeft}`}
              </span>
            </div>

            <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-900 dark:text-slate-500 dark:group-hover:text-slate-100 transition-colors" />
          </div>
        </div>
      </div>
    </Link>
  );

  /* -------------------------------------------------------------
   * RENDER: 2. Grid Compact Card (Sharp Vertical)
   * ------------------------------------------------------------- */
  const renderGrid = () => (
    <Link
      href={`/sessions/${sessionId}`}
      suppressHydrationWarning
      className={clsx(
        "group flex flex-col overflow-hidden rounded-sm border border-slate-300/90 bg-white transition-colors hover:border-slate-500 dark:border-slate-700/90 dark:bg-slate-900 dark:hover:border-slate-500",
        isPastSession && "opacity-75 hover:opacity-100 bg-slate-50/70 dark:bg-slate-900/70",
        className,
      )}
    >
      <div className="relative h-24 sm:h-28 w-full overflow-hidden bg-slate-900 shrink-0">
        <img
          src={imageSrc}
          alt={session.title}
          onError={() => setImageSrc(DEFAULT_BADMINTON_COVER)}
          loading="lazy"
          className={clsx(
            "h-full w-full object-cover",
            isPastSession && "grayscale-[35%]",
          )}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30 pointer-events-none" />

        <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-1 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1">
            <span className="rounded-sm bg-slate-950/80 px-1.5 py-0.5 text-[9.5px] font-semibold text-white leading-none">
              {matchType}
            </span>
            {session.depositRequired && (
              <span
                className="rounded-sm bg-emerald-700 p-0.5 text-white"
                title="Cọc VietQR trực tiếp cho Host"
              >
                <ShieldCheck className="h-2.5 w-2.5" />
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 pointer-events-auto">
            {thumbnailStatusBadge}

            <button
              type="button"
              suppressHydrationWarning
              onClick={handleShare}
              title="Chia sẻ kèo"
              className="p-1 rounded-sm bg-black/60 text-white/85 hover:text-white hover:bg-black/80 transition-colors"
            >
              <Share2 className="h-3 w-3" />
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={handleToggleSave}
              title={isSaved ? "Bỏ lưu kèo" : "Lưu kèo"}
              className={clsx(
                "p-1 rounded-sm transition-colors",
                isSaved
                  ? "bg-amber-500 text-white"
                  : "bg-black/60 text-white/85 hover:text-white hover:bg-black/80",
              )}
            >
              <Bookmark
                className={clsx("h-3 w-3", isSaved && "fill-white")}
              />
            </button>
          </div>
        </div>

        <div className="absolute bottom-2 right-2 rounded-sm bg-slate-950/85 px-1.5 py-0.5 text-right pointer-events-none tabular-nums">
          {session.hasGenderPricing && session.priceFemale !== undefined ? (
            <div className="flex items-center gap-1 text-[10px] font-semibold leading-none text-white">
              <span>
                Nam {session.price > 0 ? `${Math.round(session.price / 1000)}k` : "0k"}
              </span>
              <span className="text-white/40">/</span>
              <span className="text-rose-200">
                Nữ {session.priceFemale > 0 ? `${Math.round(session.priceFemale / 1000)}k` : "0k"}
              </span>
            </div>
          ) : (
            <span className="text-[11px] font-bold text-emerald-400 leading-none">
              {session.price > 0
                ? `${session.price.toLocaleString("vi-VN")}đ`
                : "Chia sân"}
            </span>
          )}
        </div>
      </div>

      <div className="p-2.5 flex-1 flex flex-col justify-between">
        <div>
          <div
            suppressHydrationWarning
            className={clsx(
              "inline-flex items-center gap-1 text-[10.5px] font-semibold px-1.5 py-0.5 rounded-sm border leading-tight mb-1 tabular-nums",
              timeInfo.badgeStyle.bg,
              timeInfo.badgeStyle.text,
              timeInfo.badgeStyle.border,
            )}
          >
            <Clock className="h-3 w-3 shrink-0 opacity-75" />
            <span suppressHydrationWarning className="truncate">
              {timeInfo.time} · {timeInfo.date}
            </span>
          </div>

          <h3 className="mt-0.5 text-xs font-semibold text-slate-900 group-hover:text-emerald-800 dark:text-slate-100 dark:group-hover:text-emerald-400 transition-colors line-clamp-1 leading-snug">
            {session.venueName}
          </h3>

          <p className="flex items-center gap-1 text-[10.5px] text-slate-500 dark:text-slate-400 line-clamp-1 leading-tight mt-0.5">
            <MapPin className="h-2.5 w-2.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <span className="truncate">
              {session.district || "TP.HCM"}
              {session.courtNumber ? ` · Sân ${session.courtNumber}` : ""}
            </span>
          </p>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <SkillBadge level={skillLevel} className="text-[9.5px]" />
            {hostName && (
              <span
                className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[100px]"
                title={hostName}
              >
                {hostName}
              </span>
            )}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-slate-200/80 dark:border-slate-800 pt-1.5 text-[10.5px] tabular-nums">
          <div className="flex items-center gap-1.5">
            {renderAvatarStack("h-4 w-4 text-[8px]")}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {currentCount}/{maxCount}
            </span>
            <span
              className={clsx(
                "font-medium text-[10px]",
                isFull
                  ? "text-slate-400 dark:text-slate-500"
                  : isAlmostFull
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-emerald-700 dark:text-emerald-400",
              )}
            >
              · {slotsLeft > 0 ? `Còn ${slotsLeft}` : "Đủ"}
            </span>
          </div>
          <ArrowRight className="h-3 w-3 text-slate-400 group-hover:text-slate-900 dark:text-slate-500 dark:group-hover:text-slate-100 transition-colors" />
        </div>
      </div>
    </Link>
  );

  /* -------------------------------------------------------------
   * RENDER: 3. Auto Layout
   * ------------------------------------------------------------- */
  if (layout === "horizontal") return renderHorizontal();
  if (layout === "grid") return renderGrid();

  return (
    <>
      <div className="block sm:hidden">{renderHorizontal()}</div>
      <div className="hidden sm:block">{renderHorizontal()}</div>
    </>
  );
}
