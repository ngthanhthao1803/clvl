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
      bg: "bg-emerald-50",
      text: "text-emerald-800",
      border: "border-emerald-200/70",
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
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-200/70",
  };

  if (isPast) {
    statusText = "Đã diễn ra";
    dateLabel =
      dayDiff === 0 ? "Hôm nay (Đã qua)" : `${formattedDate} (Đã qua)`;
    badgeStyle = {
      bg: "bg-slate-100",
      text: "text-slate-500",
      border: "border-slate-200",
    };
  } else if (isLive) {
    statusText = "Đang diễn ra";
    dateLabel = "Đang đánh ngay lúc này";
    badgeStyle = {
      bg: "bg-rose-50",
      text: "text-rose-700",
      border: "border-rose-200",
    };
  } else if (isStartingSoon) {
    const minutesLeft = Math.max(1, Math.round(diffMs / (60 * 1000)));
    statusText = `Bắt đầu sau ${minutesLeft} phút`;
    dateLabel = `Sắp đấu (${minutesLeft}p)`;
    badgeStyle = {
      bg: "bg-amber-50",
      text: "text-amber-800",
      border: "border-amber-300",
    };
  } else if (isTonight) {
    statusText = "Tối nay";
    dateLabel = "Tối nay";
    badgeStyle = {
      bg: "bg-emerald-100/90",
      text: "text-emerald-900",
      border: "border-emerald-300",
    };
  } else if (isToday) {
    statusText = "Hôm nay";
    dateLabel = "Hôm nay";
    badgeStyle = {
      bg: "bg-emerald-100/90",
      text: "text-emerald-900",
      border: "border-emerald-300",
    };
  } else if (isTomorrow) {
    statusText = "Ngày mai";
    dateLabel = "Ngày mai";
    badgeStyle = {
      bg: "bg-sky-50",
      text: "text-sky-800",
      border: "border-sky-200",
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
    (session as any).duration || 120,
  );
  const matchType = formatMatchType(session.matchType);

  const currentCount =
    session.currentPlayers ?? session.currentPlayersCount ?? 0;
  const maxCount = session.maxPlayers || 8;
  const slotsLeft = Math.max(0, maxCount - currentCount);
  const fillPercent = Math.min(
    100,
    Math.max(8, Math.round((currentCount / maxCount) * 100)),
  );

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

  const progressBarColor = isPastSession
    ? "bg-slate-300"
    : isFull
      ? "bg-rose-500"
      : isAlmostFull
        ? "bg-amber-500"
        : "bg-emerald-500";

  // Mini badge on image
  const thumbnailStatusBadge = isCancelled ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center rounded-md bg-rose-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs"
    >
      Đã hủy
    </span>
  ) : isPastSession ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center gap-0.5 rounded-md bg-slate-800/90 backdrop-blur-xs px-1.5 py-0.5 text-[9px] font-bold text-slate-300 border border-white/10 shadow-xs"
    >
      Đã diễn ra
    </span>
  ) : timeInfo.isLive ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center gap-1 rounded-md bg-rose-600/95 backdrop-blur-xs px-1.5 py-0.5 text-[9px] font-black text-white shadow-xs animate-pulse"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
      🔴 Đang đánh
    </span>
  ) : timeInfo.isStartingSoon ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center gap-1 rounded-md bg-amber-500/95 backdrop-blur-xs px-1.5 py-0.5 text-[9px] font-black text-white shadow-xs animate-pulse"
    >
      ⚡ Sắp đánh
    </span>
  ) : isFull ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center rounded-md bg-slate-900/80 px-1.5 py-0.5 text-[9px] font-medium text-slate-200"
    >
      Đã đủ
    </span>
  ) : isAlmostFull ? (
    <span
      suppressHydrationWarning
      className="inline-flex items-center gap-1 rounded-md bg-amber-500/95 px-1.5 py-0.5 text-[9px] font-black text-white shadow-xs"
    >
      <span className="h-1 w-1 rounded-full bg-white animate-pulse" />
      Còn {slotsLeft}
    </span>
  ) : (
    <span
      suppressHydrationWarning
      className="inline-flex items-center gap-1 rounded-md bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs"
    >
      Còn {slotsLeft} chỗ
    </span>
  );

  const renderAvatarStack = (sizeClass = "h-5 w-5 text-[9px]") => (
    <div className="flex items-center -space-x-1.5 overflow-hidden">
      {avatarItems.map((item, idx) =>
        item.avatar ? (
          <img
            key={idx}
            src={item.avatar}
            alt={item.name}
            title={item.name}
            className={clsx(
              "inline-block rounded-full object-cover ring-2 ring-white shrink-0",
              sizeClass,
            )}
          />
        ) : (
          <span
            key={idx}
            title={item.name}
            className={clsx(
              "inline-flex items-center justify-center rounded-full font-black ring-2 ring-white shrink-0",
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
            "inline-flex items-center justify-center rounded-full bg-slate-100 text-slate-700 font-extrabold ring-2 ring-white shrink-0",
            sizeClass,
          )}
        >
          +{extraPlayersCount}
        </span>
      )}
    </div>
  );

  /* -------------------------------------------------------------
   * RENDER: 1. Horizontal Compact Card (Mobile-First High Density)
   * ------------------------------------------------------------- */
  const renderHorizontal = () => (
    <Link
      href={`/sessions/${sessionId}`}
      suppressHydrationWarning
      className={clsx(
        "group flex items-stretch gap-2.5 sm:gap-3 rounded-2xl border border-slate-200/90 bg-white p-2 sm:p-2.5 shadow-xs transition-all duration-200 hover:border-emerald-400 hover:shadow-md active:scale-[0.995]",
        isPastSession &&
          "opacity-75 hover:opacity-100 bg-slate-50/70 border-slate-200",
        className,
      )}
    >
      {/* Left Thumbnail (Fixed compact width, full height) */}
      <div className="relative w-24 sm:w-28 shrink-0 overflow-hidden rounded-xl bg-slate-900 self-stretch min-h-[100px]">
        <img
          src={imageSrc}
          alt={session.title}
          onError={() => setImageSrc(DEFAULT_BADMINTON_COVER)}
          loading="lazy"
          className={clsx(
            "h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105",
            isPastSession && "grayscale-[30%]",
          )}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30 pointer-events-none" />

        {/* Top Mini Pill: Match Type */}
        <div className="absolute top-1.5 left-1.5 pointer-events-none">
          <span className="rounded-md bg-black/65 backdrop-blur-xs px-1.5 py-0.5 text-[9px] font-bold text-white border border-white/20 leading-none">
            {matchType}
          </span>
        </div>

        {/* Bottom Mini Pill: Slots Status */}
        <div className="absolute bottom-2 inset-x-1.5 pointer-events-none text-center">
          {thumbnailStatusBadge}
        </div>

        {/* Bottom 3px Slot Progress Bar */}
        <div className="absolute bottom-0 inset-x-0 h-1 bg-black/40 pointer-events-none">
          <div
            className={clsx("h-full transition-all duration-500", progressBarColor)}
            style={{ width: `${fillPercent}%` }}
          />
        </div>
      </div>

      {/* Right Column: Rich Info */}
      <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
        {/* Row 1: Datetime Badge + Escrow / Status */}
        <div className="flex items-center justify-between gap-1">
          <div
            suppressHydrationWarning
            className={clsx(
              "inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md border leading-tight transition-colors",
              timeInfo.badgeStyle.bg,
              timeInfo.badgeStyle.text,
              timeInfo.badgeStyle.border,
            )}
          >
            <Clock className="h-3 w-3 shrink-0" />
            <span suppressHydrationWarning>{timeInfo.time}</span>
            <span className="opacity-50">·</span>
            <span suppressHydrationWarning>{timeInfo.date}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {session.depositRequired && (
              <span
                className="inline-flex items-center gap-0.5 rounded-md bg-teal-50 px-1.5 py-0.5 text-[9.5px] font-bold text-teal-700 border border-teal-200/80 leading-none"
                title="Chuyển khoản cọc VietQR trực tiếp tới Chủ kèo"
              >
                <ShieldCheck className="h-3 w-3 text-teal-600" />
                <span className="hidden sm:inline">Cọc QR</span>
              </span>
            )}

            {/* Quick Share */}
            <button
              type="button"
              suppressHydrationWarning
              onClick={handleShare}
              title="Chia sẻ kèo đấu"
              className="p-1 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition active:scale-90"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>

            {/* Quick Bookmark / Save */}
            <button
              type="button"
              suppressHydrationWarning
              onClick={handleToggleSave}
              title={isSaved ? "Bỏ lưu kèo" : "Lưu kèo xem sau"}
              className={clsx(
                "p-1 rounded-md transition active:scale-90",
                isSaved
                  ? "text-amber-500 bg-amber-50 hover:bg-amber-100"
                  : "text-slate-400 hover:text-amber-500 hover:bg-slate-100",
              )}
            >
              <Bookmark
                className={clsx("h-3.5 w-3.5", isSaved && "fill-amber-500")}
              />
            </button>
          </div>
        </div>

        {/* Row 2: Venue Name (Bold) + District */}
        <div className="mt-0.5">
          <h3 className="text-xs sm:text-[13.5px] font-bold text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-1 leading-snug">
            {session.venueName}
            {session.courtNumber ? (
              <span className="font-semibold text-slate-500 text-[11px] ml-1">
                (Sân {session.courtNumber})
              </span>
            ) : null}
          </h3>
          <p className="flex items-center gap-1 text-[10.5px] text-slate-500 line-clamp-1 leading-tight mt-0.5">
            <MapPin className="h-3 w-3 text-emerald-600 shrink-0" />
            <span className="truncate font-medium text-slate-600">
              {session.district
                ? `${session.district}`
                : session.city || "TP.HCM"}
            </span>
            <span className="text-slate-300">·</span>
            <span className="truncate text-slate-400">{session.title}</span>
          </p>
        </div>

        {/* Row 3: Skill Badge + Host Info */}
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px]">
          <SkillBadge level={skillLevel} className="text-[9.5px] px-1.5 py-0" />

          {hostName && (
            <div className="inline-flex items-center gap-1 text-slate-600 text-[10.5px] truncate max-w-[155px] sm:max-w-none">
              <span className="h-1 w-1 rounded-full bg-slate-300 shrink-0" />
              <span className="text-slate-400">Host:</span>
              <span className="font-semibold text-slate-700 truncate">
                {hostName}
              </span>
              {hostReputation > 0 && (
                <span className="text-amber-600 font-bold shrink-0">
                  ⭐{hostReputation}
                </span>
              )}
              {isVerifiedHost && (
                <ShieldCheck className="h-3 w-3 text-emerald-600 shrink-0" />
              )}
            </div>
          )}
        </div>

        {/* Row 4: Price + Avatar Stack + Slots Progress & CTA */}
        <div className="mt-1.5 flex items-center justify-between border-t border-slate-100 pt-1.5 text-xs gap-2">
          {session.hasGenderPricing && session.priceFemale !== undefined ? (
            <div className="flex items-center gap-1 text-[10.5px] font-bold shrink-0">
              <span className="text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/60 leading-none">
                ♂ {session.price.toLocaleString("vi-VN")}đ
              </span>
              <span className="text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200/60 leading-none">
                ♀{" "}
                {session.priceFemale > 0
                  ? `${session.priceFemale.toLocaleString("vi-VN")}đ`
                  : "Free"}
              </span>
            </div>
          ) : (
            <div className="flex items-baseline gap-1 shrink-0">
              <span className="text-xs sm:text-[13px] font-black text-emerald-600 leading-none">
                {session.price > 0
                  ? `${session.price.toLocaleString("vi-VN")}đ`
                  : "Miễn phí"}
              </span>
              <span className="text-[9px] text-slate-400 font-medium">
                /người
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 min-w-0">
            {renderAvatarStack("h-5 w-5 text-[9px]")}

            <div className="flex flex-col items-end">
              <div className="flex items-center gap-1 text-[10px] text-slate-500 font-medium leading-none">
                <span className="font-bold text-slate-800">
                  {currentCount}/{maxCount}
                </span>
                <span
                  className={clsx(
                    "hidden sm:inline text-[9.5px] font-bold",
                    isFull
                      ? "text-slate-400"
                      : isAlmostFull
                        ? "text-amber-600"
                        : "text-emerald-600",
                  )}
                >
                  {isFull ? "(Đủ)" : `(Còn ${slotsLeft})`}
                </span>
              </div>
              <div className="mt-1 w-14 sm:w-16 h-1 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={clsx(
                    "h-full rounded-full transition-all duration-500",
                    progressBarColor,
                  )}
                  style={{ width: `${fillPercent}%` }}
                />
              </div>
            </div>

            <span className="inline-flex items-center text-xs font-bold text-emerald-700 group-hover:text-emerald-800 transition-colors">
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );

  /* -------------------------------------------------------------
   * RENDER: 2. Grid Compact Card (Ultra-Compact Vertical)
   * ------------------------------------------------------------- */
  const renderGrid = () => (
    <Link
      href={`/sessions/${sessionId}`}
      suppressHydrationWarning
      className={clsx(
        "group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md active:scale-[0.995]",
        isPastSession &&
          "opacity-75 hover:opacity-100 bg-slate-50/70 border-slate-200",
        className,
      )}
    >
      {/* Compact Image Header */}
      <div className="relative h-24 sm:h-28 w-full overflow-hidden bg-slate-900 shrink-0">
        <img
          src={imageSrc}
          alt={session.title}
          onError={() => setImageSrc(DEFAULT_BADMINTON_COVER)}
          loading="lazy"
          className={clsx(
            "h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105",
            isPastSession && "grayscale-[30%]",
          )}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/35 pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-1 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1">
            <span className="rounded-md bg-black/65 backdrop-blur-xs px-1.5 py-0.5 text-[9px] font-bold text-white border border-white/20 leading-none">
              {matchType}
            </span>
            {session.depositRequired && (
              <span
                className="rounded-md bg-teal-500/95 backdrop-blur-xs p-0.5 text-white shadow-xs border border-white/20"
                title="Cọc VietQR trực tiếp cho Host"
              >
                <ShieldCheck className="h-2.5 w-2.5" />
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 pointer-events-auto">
            {thumbnailStatusBadge}

            {/* Quick Share */}
            <button
              type="button"
              suppressHydrationWarning
              onClick={handleShare}
              title="Chia sẻ kèo đấu"
              className="p-1 rounded-md bg-black/55 backdrop-blur-xs text-white/85 hover:text-white hover:bg-black/75 border border-white/20 transition active:scale-90"
            >
              <Share2 className="h-3 w-3" />
            </button>

            {/* Quick Bookmark / Save */}
            <button
              type="button"
              suppressHydrationWarning
              onClick={handleToggleSave}
              title={isSaved ? "Bỏ lưu kèo" : "Lưu kèo xem sau"}
              className={clsx(
                "p-1 rounded-md backdrop-blur-xs border transition active:scale-90",
                isSaved
                  ? "bg-amber-500 text-white border-amber-400"
                  : "bg-black/55 text-white/85 hover:text-white hover:bg-black/75 border-white/20",
              )}
            >
              <Bookmark
                className={clsx("h-3 w-3", isSaved && "fill-white")}
              />
            </button>
          </div>
        </div>

        {/* Bottom Price on Image */}
        <div className="absolute bottom-2 right-2 rounded-md bg-slate-950/85 backdrop-blur-xs px-1.5 py-0.5 text-right border border-white/15 pointer-events-none">
          {session.hasGenderPricing && session.priceFemale !== undefined ? (
            <div className="flex items-center gap-1 text-[9.5px] font-bold leading-none">
              <span className="text-blue-300">
                ♂
                {session.price > 0
                  ? `${Math.round(session.price / 1000)}k`
                  : "Free"}
              </span>
              <span className="text-white/40">·</span>
              <span className="text-rose-300">
                ♀
                {session.priceFemale > 0
                  ? `${Math.round(session.priceFemale / 1000)}k`
                  : "Free"}
              </span>
            </div>
          ) : (
            <>
              <span className="text-[11px] sm:text-xs font-black text-emerald-400 leading-none">
                {session.price > 0
                  ? `${session.price.toLocaleString("vi-VN")}đ`
                  : "Free"}
              </span>
              <span className="text-[8.5px] text-slate-300 ml-0.5 font-normal">
                /ng
              </span>
            </>
          )}
        </div>

        {/* Bottom 3px Slot Progress Bar */}
        <div className="absolute bottom-0 inset-x-0 h-1 bg-black/40 pointer-events-none">
          <div
            className={clsx("h-full transition-all duration-500", progressBarColor)}
            style={{ width: `${fillPercent}%` }}
          />
        </div>
      </div>

      {/* Content Body */}
      <div className="p-2 sm:p-2.5 flex-1 flex flex-col justify-between">
        <div>
          {/* Time highlight */}
          <div
            suppressHydrationWarning
            className={clsx(
              "inline-flex items-center gap-1 text-[10.5px] font-bold px-1.5 py-0.5 rounded-md border leading-tight mb-0.5",
              timeInfo.badgeStyle.bg,
              timeInfo.badgeStyle.text,
              timeInfo.badgeStyle.border,
            )}
          >
            <Clock className="h-3 w-3 shrink-0" />
            <span suppressHydrationWarning className="truncate">
              {timeInfo.time} · {timeInfo.date}
            </span>
          </div>

          {/* Venue & District */}
          <h3 className="mt-1 text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-1 leading-snug">
            {session.venueName}
          </h3>

          <p className="flex items-center gap-1 text-[10px] text-slate-500 line-clamp-1 leading-tight mt-0.5">
            <MapPin className="h-2.5 w-2.5 text-slate-400 shrink-0" />
            <span className="truncate">
              {session.district || "TP.HCM"}
              {session.courtNumber ? ` · Sân ${session.courtNumber}` : ""}
            </span>
          </p>

          {/* Skill & Host */}
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            <SkillBadge level={skillLevel} className="text-[9px] px-1 py-0" />
            {hostName && (
              <span
                className="text-[9.5px] text-slate-500 truncate max-w-[95px]"
                title={hostName}
              >
                {hostName} {hostReputation > 0 ? `⭐${hostReputation}` : ""}
              </span>
            )}
          </div>
        </div>

        {/* Bottom Avatar Stack, Slots & Arrow */}
        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5 text-[10.5px]">
          <div className="flex items-center gap-1.5">
            {renderAvatarStack("h-4 w-4 text-[8px]")}
            <span className="font-bold text-slate-700 text-[10px]">
              {currentCount}/{maxCount}
            </span>
            <span
              className={clsx(
                "font-bold text-[9.5px]",
                isFull
                  ? "text-slate-400"
                  : isAlmostFull
                    ? "text-amber-600"
                    : "text-emerald-600",
              )}
            >
              {slotsLeft > 0 ? `(${slotsLeft} trống)` : "(Hết)"}
            </span>
          </div>
          <ArrowRight className="h-3 w-3 text-emerald-600 group-hover:translate-x-0.5 transition-transform" />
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
