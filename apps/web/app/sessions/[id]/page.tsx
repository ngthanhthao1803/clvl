"use client";

import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  KeyRound,
  MapPin,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  UserX,
  Wallet,
  Navigation,
  Bookmark,
  Share2,
  ArrowLeft,
  Calendar,
  Users,
  ChevronRight,
  Info,
  Check,
  Edit3,
  ExternalLink,
  Camera,
  Ticket,
  Locate,
  X,
  Bell,
  Phone,
  Star,
  Repeat,
  ClipboardList,
} from "lucide-react";
import { api, paymentsApi, ratingsApi, sessionsApi } from "@/lib/api";
import { MapWrapper } from "@/components/map/MapWrapper";
import {
  resolveLocationCoords,
  getDistanceKm,
  formatDistanceKm,
  estimateTravelMinutes,
} from "@/lib/vietnam-locations";
import { SkillBadge } from "@/components/ui/SkillBadge";
import {
  DEFAULT_BADMINTON_COVER,
  compressCoverImageFile,
  resolveCoverImage,
} from "@/lib/badminton-covers";
import { useSavedSessionsStore } from "@/stores/saved-sessions-store";
import { shareSession } from "@/lib/share";
import { toast } from "@/stores/toast-store";
import { useAuthStore } from "@/stores/auth-store";
import { PaymentQRModal } from "@/components/modals/PaymentQRModal";
import { CheckInModal } from "@/components/modals/CheckInModal";
import { DisputeModal } from "@/components/modals/DisputeModal";
import { DepositReceiptModal } from "@/components/modals/DepositReceiptModal";
import { PayoutConfirmModal } from "@/components/modals/PayoutConfirmModal";
import { RatingModal } from "@/components/modals/RatingModal";

function formatMatchType(type?: string): string {
  if (!type) return "Giao lưu";
  const lower = type.toLowerCase().replace(/[-_]/g, " ");
  if (lower.includes("mixed")) return "Đôi Nam Nữ";
  if (lower.includes("doubles") || lower.includes("đôi")) return "Đôi Nam/Nữ";
  if (lower.includes("singles") || lower.includes("đơn")) return "Đơn Nam/Nữ";
  return type;
}

function triggerConfetti() {
  if (typeof document === "undefined") return;
  const colors = ["#10b981", "#f59e0b", "#0ea5e9", "#f43f5e", "#14b8a6", "#a855f7"];
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.inset = "0";
  container.style.pointerEvents = "none";
  container.style.zIndex = "9999";
  container.style.overflow = "hidden";
  document.body.appendChild(container);

  for (let i = 0; i < 42; i++) {
    const piece = document.createElement("div");
    const size = 6 + Math.random() * 6;
    const startX = 50 + (Math.random() - 0.5) * 30;
    const dx = (Math.random() - 0.5) * 380;
    const dy = 220 + Math.random() * 340;
    const rot = (Math.random() - 0.5) * 720;

    piece.style.position = "absolute";
    piece.style.left = `${startX}%`;
    piece.style.top = "18%";
    piece.style.width = `${size}px`;
    piece.style.height = `${size * 0.65}px`;
    piece.style.borderRadius = "2px";
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.opacity = "1";
    piece.style.transform = "translate3d(0,0,0) rotate(0deg)";
    piece.style.transition = `transform ${1.1 + Math.random() * 0.8}s cubic-bezier(0.22, 1, 0.36, 1), opacity ${1.2 + Math.random() * 0.7}s ease-out`;
    container.appendChild(piece);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        piece.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`;
        piece.style.opacity = "0";
      });
    });
  }

  setTimeout(() => {
    container.remove();
  }, 2200);
}

export default function SessionDetailsPage() {
  const params = useParams<{ id: string }>();
  const user = useAuthStore((state) => state.user);
  const router = useRouter();
  const queryClient = useQueryClient();

  const [notice, setNotice] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedRecruit, setCopiedRecruit] = useState(false);
  const [guestCount, setGuestCount] = useState(0);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [locatingDistance, setLocatingDistance] = useState(false);
  const [isUpdatingCover, setIsUpdatingCover] = useState(false);

  // Modals state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentOrderData, setPaymentOrderData] = useState<any>(null);
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [hasRatedHost, setHasRatedHost] = useState(false);

  const sessionQuery = useQuery({
    queryKey: ["session", params.id],
    queryFn: async () => {
      const response = await api.get(`/sessions/${params.id}`);
      return response.data.data.session;
    },
  });

  const session = sessionQuery.data;
  const sessionId = params.id || session?.id || session?._id || "";

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Saved Session store hook
  const rawIsSaved = useSavedSessionsStore((s) => s.isSaved(sessionId));
  const isSaved = mounted ? rawIsSaved : false;
  const toggleSave = useSavedSessionsStore((s) => s.toggleSave);

  const handleToggleSave = () => {
    if (!session) return;
    const saved = toggleSave(session);
    if (saved) {
      toast.success(
        "Đã lưu kèo vào danh sách!",
        "Bạn có thể vào tab 'Đã lưu' để xem lại bất cứ lúc nào.",
      );
    } else {
      toast.info("Đã bỏ lưu kèo");
    }
  };

  const handleShare = async () => {
    if (!session) return;
    await shareSession({
      id: sessionId,
      title: session.title,
      venueName: session.venueName,
      datetime: session.datetime,
      price: session.price,
    });
  };

  const hostId = session?.host?._id ?? session?.host?.id ?? session?.host;
  const canEdit = Boolean(user?.id && hostId && user.id === hostId);

  const myPlayer = (session?.players || []).find(
    (p: any) => (p.user?._id ?? p.user?.id ?? p.user) === user?.id,
  );

  // Mutations
  const joinMutation = useMutation({
    mutationFn: async () => sessionsApi.joinSession(params.id ?? "", guestCount),
    onSuccess: async () => {
      setGuestCount(0);
      await sessionQuery.refetch();
      if (session?.depositRequired && !canEdit) {
        setNotice({
          type: "info",
          text: "Đã đăng ký slot! Quét mã VietQR để chuyển khoản cọc trực tiếp cho Chủ kèo (Host).",
        });
        createDepositMutation.mutate();
      } else {
        triggerConfetti();
        setNotice({
          type: "success",
          text: "Đã tham gia buổi chơi thành công! Bạn đã có tên trong danh sách.",
        });
      }
    },
    onError: (err: any) => {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Không thể tham gia buổi chơi",
      });
    },
  });

  const waitlistMutation = useMutation({
    mutationFn: async () => sessionsApi.toggleWaitlist(params.id ?? ""),
    onSuccess: (res) => {
      const onWaitlist = res.data?.data?.onWaitlist;
      sessionQuery.refetch();
      if (onWaitlist) {
        toast.success(
          "Đã đăng ký danh sách chờ",
          "Hệ thống sẽ thông báo ngay khi có thành viên hủy chỗ.",
        );
      } else {
        toast.info("Đã rời khỏi danh sách chờ");
      }
    },
    onError: (err: any) => {
      toast.error(
        "Không thể cập nhật danh sách chờ",
        err?.response?.data?.message || "Vui lòng thử lại sau.",
      );
    },
  });

  const ratingMutation = useMutation({
    mutationFn: async (payload: {
      overall: number;
      skill: number;
      attitude: number;
      punctuality: number;
      comment: string;
    }) => {
      if (!hostId) throw new Error("Không xác định được chủ kèo");
      return ratingsApi.createRating(params.id ?? "", {
        rateeId: String(hostId),
        overall: payload.overall,
        criteria: {
          skill: payload.skill,
          attitude: payload.attitude,
          punctuality: payload.punctuality,
        },
        comment: payload.comment.trim() || undefined,
      });
    },
    onSuccess: () => {
      setHasRatedHost(true);
      toast.success("Cảm ơn bạn đã đánh giá buổi chơi!");
      sessionQuery.refetch();
    },
  });

  const respondMutation = useMutation({
    mutationFn: async ({
      userId,
      approve,
    }: {
      userId: string;
      approve: boolean;
    }) => sessionsApi.respondJoinRequest(params.id ?? "", userId, approve),
    onSuccess: () => {
      sessionQuery.refetch();
    },
  });

  const createDepositMutation = useMutation({
    mutationFn: async () => {
      const res = await paymentsApi.createDepositOrder(params.id ?? "");
      return res.data.data;
    },
    onSuccess: (data) => {
      if (data?.isFree) {
        triggerConfetti();
        sessionQuery.refetch();
        setNotice({
          type: "success",
          text: "Xác nhận thành công! Bạn là Nữ và được miễn phí vé tham gia buổi chơi này.",
        });
        return;
      }
      setPaymentOrderData(data);
      setIsPaymentModalOpen(true);
    },
    onError: (err: any) => {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Không thể tạo mã thanh toán",
      });
    },
  });

  const cancelBookingMutation = useMutation({
    mutationFn: async () => {
      const confirmMsg = session?.depositRequired
        ? `Quy ước hủy slot: Nếu hủy trước ${session.cancelPolicyHours || 12}h, bạn có thể nhắn trực tiếp Host để nhận hoàn tiền cọc P2P. Nếu hủy sát giờ, bạn bị trừ 15 điểm uy tín. Bạn có chắc chắn muốn hủy?`
        : "Bạn có chắc chắn muốn hủy đăng ký tham gia buổi chơi này không?";
      const confirmed = window.confirm(confirmMsg);
      if (!confirmed) return;
      return paymentsApi.cancelBooking(params.id ?? "");
    },
    onSuccess: (res: any) => {
      sessionQuery.refetch();
      const data = res?.data?.data;
      if (!session?.depositRequired && !data?.hadDeposit) {
        setNotice({
          type: "success",
          text: "Đã hủy đăng ký tham gia buổi chơi.",
        });
      } else if (data?.isFullRefund) {
        setNotice({
          type: "success",
          text: `Đã hủy slot đúng hạn. Hãy nhắn trực tiếp cho Host trong phòng chat để nhận hoàn khoản cọc ${(data.refundAmount || session?.depositAmount || 0).toLocaleString()}đ.`,
        });
      } else {
        setNotice({
          type: "info",
          text: "Đã hủy slot sát giờ. Tài khoản của bạn bị trừ 15 điểm uy tín cộng đồng.",
        });
      }
    },
    onError: (err: any) => {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Không thể hủy tham gia",
      });
    },
  });

  const releasePayoutMutation = useMutation({
    mutationFn: async () => paymentsApi.releasePayout(params.id ?? ""),
    onSuccess: (res) => {
      sessionQuery.refetch();
      setNotice({
        type: "success",
        text:
          res.data?.data?.message ||
          res.data?.message ||
          "Đã xác nhận hoàn tất buổi chơi (+3 điểm uy tín Host)!",
      });
    },
    onError: (err: any) => {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Không thể xác nhận hoàn tất lúc này",
      });
    },
  });

  const markNoShowMutation = useMutation({
    mutationFn: async (targetUserId: string) => {
      const confirmed = window.confirm(
        "Xác nhận báo cáo người chơi này bùng kèo (No-show)? Người này sẽ mất tiền cọc và bị trừ 25 điểm uy tín.",
      );
      if (!confirmed) return;
      return paymentsApi.markNoShow(params.id ?? "", targetUserId);
    },
    onSuccess: () => {
      sessionQuery.refetch();
      setNotice({
        type: "success",
        text: "Đã đánh dấu bùng kèo (No-show) thành công.",
      });
    },
    onError: (err: any) => {
      setNotice({
        type: "error",
        text: err.response?.data?.message || "Có lỗi xảy ra",
      });
    },
  });

  if (sessionQuery.isLoading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Đang tải thông tin buổi chơi...
        </p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 text-center p-6">
        <div className="h-12 w-12 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-400 dark:text-slate-500">
          <Calendar className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Không tìm thấy buổi chơi
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          Buổi chơi này có thể đã bị xóa hoặc đường dẫn không chính xác.
        </p>
        <Link
          href="/explore"
          className="mt-2 rounded-sm bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors"
        >
          Khám phá kèo khác
        </Link>
      </div>
    );
  }

  const hasPaidDeposit =
    myPlayer?.paymentStatus === "escrow_held" ||
    myPlayer?.paymentStatus === "paid";
  const hasAttended = myPlayer?.attendanceStatus === "attended";
  const isPending = myPlayer?.status === "pending";
  const isJoined =
    myPlayer?.status === "joined" || myPlayer?.status === "host";

  const matchStart = new Date(session.datetime).getTime();
  const matchDuration = (session.duration || 120) * 60 * 1000;
  const matchEnd = matchStart + matchDuration;
  const now = Date.now();
  const isPastSession =
    !isNaN(matchStart) && (now > matchEnd || session.status === "completed");
  const isLiveSession =
    !isNaN(matchStart) && now >= matchStart && now <= matchEnd;
  const isStartingSoon =
    !isNaN(matchStart) &&
    matchStart - now > 0 &&
    matchStart - now <= 2 * 60 * 60 * 1000;

  const currentCount =
    session.currentPlayersCount ??
    session.currentPlayers ??
    session.players?.filter(
      (p: any) => p.status === "joined" || p.status === "host",
    ).length ??
    1;
  const maxCount = session.maxPlayers || 8;
  const slotsLeft = Math.max(0, maxCount - currentCount);
  const isFull = slotsLeft <= 0;

  const skillLevel =
    session.skillRequirements ?? session.skillRequirement ?? "TB";

  const d = new Date(session.datetime);
  const isValidDate = !isNaN(d.getTime());
  const timeFormatted = isValidDate
    ? d.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "--:--";

  const dateFormatted = isValidDate
    ? d.toLocaleDateString("vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : String(session.datetime || "Chưa định ngày");

  const coverImage = resolveCoverImage(
    session.coverImage || session.imageUrl,
    sessionId || session.title,
  );

  const host = typeof session.host === "object" ? session.host : null;
  const hostName = host?.name || "CLVL Host";
  const hostReputation = Number(host?.reputation ?? 100);
  const isVerifiedHost = Boolean(host?.isVerifiedHost);

  const copyCheckInCode = () => {
    if (session.checkInCode) {
      navigator.clipboard.writeText(session.checkInCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
      toast.success("Đã sao chép mã check-in!");
    }
  };

  const durationHours = (session.duration || 120) / 60;
  const durationLabel = Number.isInteger(durationHours)
    ? `${durationHours} giờ`
    : `${durationHours.toFixed(1)} giờ`;

  const handleCopyRecruitText = () => {
    const skillArr = Array.isArray(skillLevel) ? skillLevel : [skillLevel];
    const skillText =
      skillArr.length > 1
        ? `${skillArr[0]} - ${skillArr[skillArr.length - 1]}`
        : skillArr[0] || "TB";
    const priceText =
      session.hasGenderPricing && session.priceFemale !== undefined
        ? `Nam ${(session.price || 0).toLocaleString("vi-VN")}đ / Nữ ${
            (session.priceFemale || 0) > 0
              ? `${(session.priceFemale || 0).toLocaleString("vi-VN")}đ`
              : "0đ"
          }`
        : (session.price || 0) > 0
          ? `${(session.price || 0).toLocaleString("vi-VN")}đ / người`
          : "Chia đều tiền sân & cầu";
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://danhcaulong.com";
    const shareUrl = `${origin}/sessions/${sessionId}`;

    const lines = [
      `[TUYỂN VÃNG LAI CẦU LÔNG] ${session.title}`,
      `- Thời gian: ${timeFormatted} (${durationLabel}) · ${dateFormatted}`,
      `- Sân: ${session.venueName}${session.courtNumber ? ` (Sân ${session.courtNumber})` : ""} - ${[session.district, session.city].filter(Boolean).join(", ")}`,
      `- Hình thức: ${formatMatchType(session.matchType)} | Trình độ: ${skillText}`,
      ...(session.shuttlecock ? [`- Loại cầu: ${session.shuttlecock}`] : []),
      `- Chi phí: ${priceText}${session.depositRequired ? ` (Cọc ${(session.depositAmount || 50000).toLocaleString("vi-VN")}đ)` : ""}`,
      `- Số lượng: ${currentCount}/${maxCount} (còn ${slotsLeft} chỗ trống)`,
      `- Đăng ký giữ chỗ tại: ${shareUrl}`,
    ];

    navigator.clipboard.writeText(lines.join("\n"));
    setCopiedRecruit(true);
    toast.success(
      "Đã sao chép tin tuyển vãng lai!",
      "Dán trực tiếp lên nhóm Zalo hoặc Facebook để rủ thêm người chơi.",
    );
    setTimeout(() => setCopiedRecruit(false), 2500);
  };

  const handleChatClick = () => {
    if (myPlayer) {
      router.push(`/chat/${params.id}`);
    } else {
      toast.info("Vui lòng tham gia buổi chơi trước khi vào phòng chat!");
    }
  };

  const handleQuickCoverChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file || !sessionId) return;

    try {
      setIsUpdatingCover(true);
      const compressedDataUrl = await compressCoverImageFile(file);
      await sessionsApi.updateSession(sessionId, {
        coverImage: compressedDataUrl,
      });
      await queryClient.invalidateQueries({ queryKey: ["session", params.id] });
      await queryClient.invalidateQueries({ queryKey: ["sessions"] });
      toast.success("Đã cập nhật ảnh bìa kèo đấu!");
    } catch (err: any) {
      toast.error(
        "Không thể đổi ảnh bìa",
        err?.response?.data?.message ||
          err?.message ||
          "Vui lòng thử lại với hình ảnh khác.",
      );
    } finally {
      setIsUpdatingCover(false);
      e.target.value = "";
    }
  };

  // Build participants roster with empty slots
  const activePlayers = (session.players || []).filter(
    (p: any) => p.status !== "left" && p.status !== "rejected",
  );
  const emptySlotsCount = Math.max(0, maxCount - currentCount);

  return (
    <div className="space-y-4 pb-24 max-w-6xl mx-auto">
      {/* 1. Header Bar: Breadcrumb + Action Controls */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Tất cả kèo</span>
        </Link>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyRecruitText}
            className="inline-flex items-center gap-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            title="Sao chép tin tuyển vãng lai chuẩn Zalo / Facebook"
          >
            {copiedRecruit ? (
              <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            ) : (
              <ClipboardList className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            )}
            <span className="hidden sm:inline">
              {copiedRecruit ? "Đã chép tin" : "Copy tin Zalo/FB"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            title="Chia sẻ kèo"
          >
            <Share2 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span className="hidden sm:inline">Chia sẻ</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSave}
            className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-semibold transition-colors ${
              isSaved
                ? "bg-amber-50 dark:bg-amber-950/55 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700/80"
                : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
            title={isSaved ? "Bỏ lưu kèo" : "Lưu kèo"}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${
                isSaved ? "fill-amber-500 text-amber-600 dark:text-amber-400" : "text-slate-500 dark:text-slate-400"
              }`}
            />
            <span>{isSaved ? "Đã lưu" : "Lưu"}</span>
          </button>

          <button
            type="button"
            onClick={handleChatClick}
            className="inline-flex items-center gap-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <MessageSquare className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span className="hidden sm:inline">Chat</span>
          </button>

          {canEdit && (
            <Link
              href={`/sessions/create?edit=${sessionId}`}
              className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Sửa</span>
            </Link>
          )}
        </div>
      </div>

      {/* 2. Status Alert Bar */}
      {isLiveSession && (
        <div className="flex items-center gap-2 rounded-sm border border-rose-300 dark:border-rose-700/80 bg-rose-50 dark:bg-rose-950/55 px-3.5 py-2 text-xs font-semibold text-rose-800 dark:text-rose-300">
          <span className="flex h-2 w-2 rounded-full bg-rose-600" />
          <span>Buổi chơi đang diễn ra tại sân</span>
        </div>
      )}

      {isPastSession && (
        <div className="flex items-center gap-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-600 dark:text-slate-400">
          <Clock className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
          <span>Buổi chơi này đã kết thúc. Bạn đang xem thông tin lưu trữ.</span>
        </div>
      )}

      {notice && (
        <div
          className={`rounded-sm border px-3.5 py-2 text-xs font-semibold flex items-center justify-between gap-2 ${
            notice.type === "success"
              ? "border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300"
              : notice.type === "error"
                ? "border-rose-300 dark:border-rose-700/80 bg-rose-50 dark:bg-rose-950/55 text-rose-900 dark:text-rose-200"
                : "border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/55 text-amber-900 dark:text-amber-200"
          }`}
        >
          <span>{notice.text}</span>
          <button onClick={() => setNotice(null)} className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 3. Hero Banner — Crisp & Structured */}
      <div className="relative rounded-sm overflow-hidden border border-slate-300/90 dark:border-slate-700/90 bg-white dark:bg-slate-900">
        <div className="relative h-48 sm:h-60 w-full overflow-hidden bg-slate-900">
          <img
            src={coverImage}
            alt={session.title}
            onError={(e) => {
              e.currentTarget.src = DEFAULT_BADMINTON_COVER;
            }}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-black/25" />

          <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-sm bg-slate-950/80 px-2 py-1 text-[11px] font-semibold text-white">
                {formatMatchType(session.matchType)}
              </span>
              <SkillBadge level={skillLevel} className="text-[11px] px-2 py-0.5" />
              {session.shuttlecock && (
                <span className="rounded-sm bg-slate-950/80 px-2 py-1 text-[11px] font-medium text-slate-100">
                  Cầu {session.shuttlecock}
                </span>
              )}
              {session.depositRequired ? (
                <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-700 px-2 py-1 text-[11px] font-semibold text-white">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Cọc VietQR P2P</span>
                </span>
              ) : (
                <span className="rounded-sm bg-slate-950/70 px-2 py-1 text-[11px] font-medium text-slate-200">
                  Không cần cọc
                </span>
              )}
            </div>

            {canEdit && (
              <>
                <input
                  id="quick-session-cover-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/*"
                  onChange={handleQuickCoverChange}
                  className="sr-only"
                />
                <label
                  htmlFor="quick-session-cover-input"
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-slate-950/80 hover:bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white border border-white/20 transition-colors ${
                    isUpdatingCover ? "pointer-events-none opacity-60" : ""
                  }`}
                >
                  {isUpdatingCover ? (
                    <>
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-3.5 w-3.5" />
                      <span>Đổi ảnh bìa</span>
                    </>
                  )}
                </label>
              </>
            )}
          </div>

          <div className="absolute bottom-3 inset-x-3 sm:inset-x-5 text-white">
            <h1 className="text-lg sm:text-2xl font-bold tracking-tight leading-snug">
              {session.title}
            </h1>
            <p className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-200 mt-1 font-medium">
              <MapPin className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span>{session.venueName}</span>
              {session.courtNumber && (
                <span className="text-emerald-300 font-semibold">(Sân {session.courtNumber})</span>
              )}
              <span className="text-slate-400 dark:text-slate-500">·</span>
              <span>{session.district ? `${session.district}` : session.city || "TP.HCM"}</span>
            </p>
          </div>
        </div>

        {/* Host & Time Strip */}
        <div className="p-3.5 sm:p-4 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            {host?.avatar || (host?.gender === "female" ? "/images/avatars/warrior-female.jpg" : host?.gender === "male" ? "/images/avatars/warrior-male.jpg" : "") ? (
              <img
                src={host?.avatar || (host?.gender === "female" ? "/images/avatars/warrior-female.jpg" : "/images/avatars/warrior-male.jpg")}
                alt={hostName}
                className="h-8 w-8 rounded-sm object-cover shrink-0 border border-slate-300 dark:border-slate-700"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-slate-800 text-white font-bold text-xs shrink-0">
                {(hostName?.[0] || "H").toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-900 dark:text-slate-100">{hostName}</span>
                {isVerifiedHost && (
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold text-[10.5px] inline-flex items-center gap-0.5">
                    <ShieldCheck className="h-3 w-3" /> Uy tín
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                Chủ kèo · Điểm uy tín: {hostReputation}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {session.contactPhone ? (
              <a
                href={`tel:${session.contactPhone.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors tabular-nums"
                title="SĐT / Zalo liên hệ Chủ kèo"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>Zalo/SĐT: {session.contactPhone}</span>
              </a>
            ) : session.hasContactPhone ? (
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <Phone className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                <span>SĐT Host hiện sau khi tham gia</span>
              </span>
            ) : null}

            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-sm border border-slate-300 dark:border-slate-700 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {timeFormatted} ({durationLabel})
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="capitalize">{dateFormatted}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3.5 Participant Pass — Flat, Solid, Sharp */}
      {myPlayer && (
        <div className="overflow-hidden rounded-sm border border-slate-800 bg-slate-900 text-white dark:border-emerald-700/60 dark:bg-slate-950">
          <div className="flex flex-col md:flex-row md:items-stretch">
            <div className="flex-1 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 text-emerald-400" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    Thông tin tham gia
                  </span>
                  <span className="rounded-sm bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-300">
                    #{String(sessionId).slice(-6).toUpperCase()}
                  </span>
                </div>

                {canEdit ? (
                  <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    <ShieldCheck className="h-3 w-3" />
                    CHỦ KÈO (HOST)
                  </span>
                ) : isPending && session.depositRequired && !hasPaidDeposit ? (
                  <span className="inline-flex items-center gap-1 rounded-sm bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                    CHỜ CỌC / DUYỆT
                  </span>
                ) : hasAttended ? (
                  <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    <Check className="h-3 w-3" />
                    ĐÃ CHECK-IN
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    <Check className="h-3 w-3" />
                    ĐÃ CHỐT SLOT
                  </span>
                )}
              </div>

              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Giờ lên sân
                  </span>
                  <span className="text-sm font-bold text-emerald-400 mt-0.5 block tabular-nums">
                    {timeFormatted}
                  </span>
                  <span className="text-[10.5px] text-slate-300 capitalize">
                    {dateFormatted}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Sân thi đấu
                  </span>
                  <span className="text-xs sm:text-[13px] font-semibold text-white mt-0.5 line-clamp-1 block">
                    {session.venueName}
                  </span>
                  <span className="text-[10.5px] text-slate-300">
                    {session.courtNumber ? `Sân số ${session.courtNumber}` : session.district || "TP.HCM"}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Người chơi
                  </span>
                  <span className="text-xs sm:text-[13px] font-semibold text-white mt-0.5 truncate block">
                    {user?.name || "Thành viên"}
                  </span>
                  <span className="text-[10.5px] text-slate-300">
                    Trình độ: {user?.skillLevel || "TB"}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Trạng thái
                  </span>
                  <span className="text-xs sm:text-[13px] font-semibold text-emerald-400 mt-0.5 block">
                    {canEdit
                      ? "Quản lý sân"
                      : hasPaidDeposit
                        ? "Host đã xác nhận cọc"
                        : session.depositRequired
                          ? "Chưa đặt cọc"
                          : "Đóng tại sân"}
                  </span>
                  <span className="text-[10.5px] text-slate-300">
                    {isLiveSession
                      ? "Đang diễn ra"
                      : isStartingSoon
                        ? "Sắp bắt đầu"
                        : isPastSession
                          ? "Đã hoàn thành"
                          : "Sẵn sàng thi đấu"}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t md:border-t-0 md:border-l border-slate-800 bg-slate-950/60 p-4 sm:px-5 flex flex-row md:flex-col items-center justify-between md:justify-center gap-2.5 md:w-52 shrink-0">
              {canEdit ? (
                <>
                  <div className="text-left md:text-center">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                      Mã Check-in sân
                    </span>
                    <span className="font-mono text-base sm:text-lg font-bold tracking-widest text-emerald-400">
                      {session.checkInCode || "123456"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={copyCheckInCode}
                    className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-emerald-700 hover:bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors md:w-full"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{copiedCode ? "Đã chép mã" : "Chép mã sân"}</span>
                  </button>
                </>
              ) : isPending && session.depositRequired && !hasPaidDeposit ? (
                <>
                  <div className="text-left md:text-center">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400 block">
                      Hoàn tất giữ chỗ
                    </span>
                    <span className="text-[11px] text-slate-300">
                      VietQR trực tiếp Host
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => createDepositMutation.mutate()}
                    disabled={createDepositMutation.isPending}
                    className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition-colors md:w-full"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Đặt cọc ngay</span>
                  </button>
                </>
              ) : !hasAttended ? (
                <>
                  <div className="text-left md:text-center">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                      Khi đến sân
                    </span>
                    <span className="text-[11px] text-slate-300">
                      Xác nhận có mặt
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCheckInModalOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-emerald-700 hover:bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors md:w-full"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>Check-in ngay</span>
                  </button>
                </>
              ) : (
                <div className="text-center">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Đã Check-in
                  </span>
                  <p className="text-[10.5px] text-slate-400 dark:text-slate-500 mt-0.5">
                    Chúc bạn có buổi chơi vui vẻ
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          {/* Players Roster */}
          <div className="rounded-sm border border-slate-300/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
              <div>
                <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                  Danh sách người chơi ({currentCount}/{maxCount})
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {slotsLeft > 0 ? `Còn ${slotsLeft} chỗ trống` : "Đã đủ người tham gia"}
                </p>
              </div>

              <div className="flex items-center gap-1 text-xs font-bold tabular-nums">
                <span className="text-emerald-700 dark:text-emerald-400">{currentCount}</span>
                <span className="text-slate-400 dark:text-slate-500">/</span>
                <span className="text-slate-600 dark:text-slate-400">{maxCount}</span>
              </div>
            </div>

            <div className="divide-y divide-slate-200/70 dark:divide-slate-800 mt-1">
              {activePlayers.map((p: any, idx: number) => {
                const isHost = p.status === "host";
                const rawPlayerId = p.user?._id ?? p.user?.id ?? p.user;
                const isMe = Boolean(user?.id && rawPlayerId && rawPlayerId === user.id);
                const playerId = String(rawPlayerId ?? `player-${idx}`);

                return (
                  <div
                    key={playerId}
                    className="flex items-center justify-between gap-3 py-2.5 px-1 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {p.user?.avatar || (p.user?.gender === "female" ? "/images/avatars/warrior-female.jpg" : p.user?.gender === "male" ? "/images/avatars/warrior-male.jpg" : "") ? (
                        <img
                          src={p.user?.avatar || (p.user?.gender === "female" ? "/images/avatars/warrior-female.jpg" : "/images/avatars/warrior-male.jpg")}
                          alt={p.user?.name || "Player"}
                          className="h-8 w-8 rounded-sm object-cover shrink-0 border border-slate-300 dark:border-slate-700"
                        />
                      ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs shrink-0 border border-slate-300 dark:border-slate-700">
                          {(p.user?.name?.[0] || "P").toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                            {p.user?.name ?? "Người chơi"}
                          </span>
                          {p.user?.gender === "female" && (
                            <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold">Nữ</span>
                          )}
                          {p.user?.gender === "male" && (
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">Nam</span>
                          )}
                          {isHost && (
                            <span className="rounded-sm bg-slate-900 dark:bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-white dark:text-slate-950 leading-none">
                              HOST
                            </span>
                          )}
                          {isMe && (
                            <span className="rounded-sm bg-emerald-100 dark:bg-emerald-950/75 border border-emerald-200 dark:border-emerald-800/70 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800 dark:text-emerald-300 leading-none">
                              BẠN
                            </span>
                          )}
                          {p.guestCount > 0 && (
                            <span className="rounded-sm bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-800 dark:text-slate-200 leading-none tabular-nums">
                              +{p.guestCount} bạn
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          <SkillBadge level={p.user?.skillLevel || "TB"} className="text-[9.5px] px-1 py-0" />
                          <span>· Uy tín {p.user?.reputation ?? 100}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {p.status === "pending" ? (
                        <span className="rounded-sm px-2 py-0.5 text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/55 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/80">
                          Chờ cọc / Duyệt
                        </span>
                      ) : (
                        <>
                          <span
                            className={`rounded-sm px-2 py-0.5 text-[10px] font-semibold border ${
                              p.paymentStatus === "escrow_held" || p.paymentStatus === "paid"
                                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70"
                                : p.paymentStatus === "forfeited"
                                  ? "bg-rose-50 dark:bg-rose-950/55 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            {p.paymentStatus === "escrow_held" || p.paymentStatus === "paid"
                              ? "Đã cọc"
                              : p.paymentStatus === "forfeited"
                                ? "Mất cọc"
                                : "Tại sân"}
                          </span>

                          <span
                            className={`rounded-sm px-2 py-0.5 text-[10px] font-semibold border ${
                              p.attendanceStatus === "attended"
                                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70"
                                : p.attendanceStatus === "no_show"
                                  ? "bg-rose-50 dark:bg-rose-950/55 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            {p.attendanceStatus === "attended" ? "Có mặt" : "Chờ đến"}
                          </span>
                        </>
                      )}

                      {canEdit && !isHost && p.attendanceStatus !== "no_show" && (
                        <button
                          onClick={() => markNoShowMutation.mutate(playerId)}
                          className="rounded-sm border border-rose-300 dark:border-rose-700/80 bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/60"
                          title="Báo vắng không đến"
                        >
                          Báo vắng
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {Array.from({ length: emptySlotsCount }).map((_, idx) => (
                <div
                  key={`empty-${idx}`}
                  className="flex items-center justify-between gap-3 py-2.5 px-1 text-slate-400 dark:text-slate-500"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-sm border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-xs font-semibold text-slate-400 dark:text-slate-500 tabular-nums">
                      {currentCount + idx + 1}
                    </div>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      Vị trí trống
                    </span>
                  </div>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-sm border border-emerald-200 dark:border-emerald-800/70">
                    Đang mở
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Community Cancellation & P2P Policy Card */}
          <div className="rounded-sm border border-slate-300/90 dark:border-slate-700/90 bg-slate-50 dark:bg-slate-800/70 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  Quy ước tham gia &amp; chuyển khoản trực tiếp (VietQR P2P)
                </h3>
                {session.depositRequired ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Chủ kèo yêu cầu cọc <strong>{(session.depositAmount || 50000).toLocaleString()}đ</strong> qua mã VietQR chuyển khoản trực tiếp vào tài khoản của Host.
                    Hủy trước <strong>{session.cancelPolicyHours || 12}h</strong> hãy nhắn trực tiếp Host để hoàn tiền. Nền tảng chỉ tạo mã QR hỗ trợ, không giữ tiền hộ.
                  </p>
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Kèo không yêu cầu cọc trước. Thanh toán tiền sân trực tiếp cho Host tại sân.
                    Nếu bận, vui lòng hủy trước {session.cancelPolicyHours || 12}h để nhường chỗ cho người khác.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Map & Address */}
          {(() => {
            const rawLat = Number(session.latitude || session.venue?.latitude);
            const rawLng = Number(session.longitude || session.venue?.longitude);
            const [resolvedLat, resolvedLng] =
              !Number.isNaN(rawLat) &&
              !Number.isNaN(rawLng) &&
              rawLat !== 0 &&
              rawLng !== 0
                ? [rawLat, rawLng]
                : resolveLocationCoords(
                    session.district || session.venue?.district,
                    session.city,
                    session.venueName,
                  );

            const fullAddress =
              session.venue?.address ||
              session.address ||
              `${session.venueName}, ${session.district || ""}, ${
                session.city || "TP.HCM"
              }`;

            const distKm = userCoords
              ? getDistanceKm(
                  userCoords[0],
                  userCoords[1],
                  resolvedLat,
                  resolvedLng,
                )
              : null;

            const handleMeasureDistance = () => {
              if (typeof navigator === "undefined" || !navigator.geolocation) {
                toast.error("Trình duyệt không hỗ trợ định vị GPS");
                return;
              }
              setLocatingDistance(true);
              navigator.geolocation.getCurrentPosition(
                (pos) => {
                  setLocatingDistance(false);
                  setUserCoords([pos.coords.latitude, pos.coords.longitude]);
                  toast.success("Đã tính khoảng cách từ vị trí của bạn đến sân!");
                },
                () => {
                  setLocatingDistance(false);
                  toast.info("Không thể lấy vị trí GPS hiện tại");
                },
                { enableHighAccuracy: true, timeout: 7000 },
              );
            };

            return (
              <div className="rounded-sm border border-slate-300/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-700">
                  <div className="min-w-0">
                    <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-slate-600 dark:text-slate-400 shrink-0" />
                      <span>Địa chỉ &amp; bản đồ sân đấu</span>
                    </h2>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 mt-1">
                      {session.venueName}
                      {session.courtNumber
                        ? ` (Sân số ${session.courtNumber})`
                        : ""}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{fullAddress}</p>

                    {distKm !== null && (
                      <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-sm bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        <Locate className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                        <span>
                          Cách bạn {formatDistanceKm(distKm)} · Khoảng{" "}
                          {estimateTravelMinutes(distKm)} phút đi xe máy
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {!userCoords && (
                      <button
                        type="button"
                        onClick={handleMeasureDistance}
                        disabled={locatingDistance}
                        className="inline-flex items-center gap-1 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
                      >
                        <Locate
                          className={`h-3.5 w-3.5 text-slate-500 dark:text-slate-400 ${
                            locatingDistance ? "animate-spin" : ""
                          }`}
                        />
                        <span>
                          {locatingDistance ? "Đang đo..." : "Đo khoảng cách"}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(fullAddress);
                        toast.success("Đã sao chép địa chỉ sân!");
                      }}
                      className="inline-flex items-center gap-1 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
                      title="Sao chép địa chỉ sân"
                    >
                      <Copy className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                      <span>Chép địa chỉ</span>
                    </button>

                    <a
                      href={
                        session.googleMapsUrl ||
                        session.venue?.googleMapsUrl ||
                        `https://www.google.com/maps/dir/?api=1&destination=${resolvedLat},${resolvedLng}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-sm bg-slate-900 dark:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors shrink-0"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      <span>Chỉ đường</span>
                    </a>
                  </div>
                </div>

                <div className="relative z-0 isolate mt-3 overflow-hidden rounded-sm border border-slate-300 dark:border-slate-700">
                  <MapWrapper
                    venues={[
                      {
                        id: session.id ?? session._id ?? "session",
                        sessionId: session.id ?? session._id ?? "session",
                        name: session.venueName,
                        address: fullAddress,
                        district: session.district,
                        city: session.city,
                        latitude: resolvedLat,
                        longitude: resolvedLng,
                        price: session.price,
                        hasGenderPricing: session.hasGenderPricing,
                        priceFemale: session.priceFemale,
                        sessionTitle: session.title,
                        slotsLeft,
                        maxPlayers: session.maxPlayers || 8,
                        datetime: session.datetime,
                        googleMapsUrl:
                          session.googleMapsUrl || session.venue?.googleMapsUrl,
                      },
                    ]}
                    selectedId={session.id ?? session._id ?? "session"}
                    center={[resolvedLat, resolvedLng]}
                    zoom={15}
                    showPreviewCard={false}
                    externalUserLocation={userCoords}
                    onUserLocationChange={(coords) => setUserCoords(coords)}
                    className="h-[280px] sm:h-[320px] w-full rounded-sm"
                  />
                </div>
              </div>
            );
          })()}

          {/* Notes */}
          {session.notes && (
            <div className="rounded-sm border border-slate-300/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-4">
              <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                <Info className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                Ghi chú từ Host
              </h2>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 whitespace-pre-line leading-relaxed">
                {session.notes}
              </p>
            </div>
          )}
        </div>

        {/* Right Column (5 cols): Sticky Booking Hub & Host Tools */}
        <div className="lg:col-span-5 space-y-4">
          <div className="sticky top-[4.25rem] rounded-sm border border-slate-300/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-5">
            {session.hasGenderPricing && session.priceFemale !== undefined ? (
              <div className="pb-3 border-b border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>Phí sân theo giới tính</span>
                  {session.depositRequired && (
                    <span className="text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-sm border border-emerald-200 dark:border-emerald-800/70 tabular-nums">
                      Cọc {(session.depositAmount || 50000).toLocaleString()}đ
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 tabular-nums">
                  <div className="rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-2.5 text-center">
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Tiền Nam
                    </div>
                    <div className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {(session.price || 0) > 0 ? `${(session.price || 0).toLocaleString("vi-VN")}đ` : "Miễn phí"}
                    </div>
                  </div>

                  <div className="rounded-sm border border-rose-200 dark:border-rose-800/70 bg-rose-50/50 dark:bg-rose-950/45 p-2.5 text-center">
                    <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      Tiền Nữ
                    </div>
                    <div className="text-base font-bold text-rose-900 dark:text-rose-200 mt-0.5">
                      {(session.priceFemale || 0) > 0 ? `${(session.priceFemale || 0).toLocaleString("vi-VN")}đ` : "Miễn phí"}
                    </div>
                  </div>
                </div>

                {user && (
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/70 p-2 rounded-sm border border-slate-200 dark:border-slate-700 flex items-center justify-between tabular-nums">
                    <span>Mức phí áp dụng cho bạn:</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {user.gender === "female"
                        ? ((session.priceFemale || 0) > 0 ? `${(session.priceFemale || 0).toLocaleString("vi-VN")}đ (Nữ)` : "Miễn phí (Nữ)")
                        : `${(session.price || 0).toLocaleString("vi-VN")}đ (Nam)`}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-baseline justify-between pb-3 border-b border-slate-200 dark:border-slate-700 tabular-nums">
                <div>
                  <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                    {(session.price || 0) > 0 ? `${(session.price || 0).toLocaleString("vi-VN")} đ` : "Chia sân"}
                  </span>
                  {(session.price || 0) > 0 && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium ml-1">/ người</span>
                  )}
                </div>

                {session.depositRequired && (
                  <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-sm border border-emerald-200 dark:border-emerald-800/70">
                    Cọc {(session.depositAmount || 50000).toLocaleString()}đ
                  </span>
                )}
              </div>
            )}

            {/* Slots Summary */}
            <div className="py-3 flex items-center justify-between text-xs font-semibold tabular-nums">
              <span className="text-slate-600 dark:text-slate-400">Chỗ trống</span>
              <span className={slotsLeft > 0 ? "text-emerald-700" : "text-rose-600"}>
                {currentCount}/{maxCount} · {slotsLeft > 0 ? `Còn ${slotsLeft} chỗ` : "Đã hết chỗ"}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-1">
              {!myPlayer ? (
                isPastSession ? (
                  <button disabled className="w-full rounded-sm bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 py-2.5 text-xs font-semibold text-slate-400 dark:text-slate-500 cursor-not-allowed">
                    Buổi chơi đã kết thúc
                  </button>
                ) : isFull ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          router.push(`/login?redirect=/sessions/${params.id}`);
                          return;
                        }
                        waitlistMutation.mutate();
                      }}
                      disabled={waitlistMutation.isPending}
                      className={`w-full rounded-sm py-2.5 px-3 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                        session.isOnWaitlist
                          ? "border border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white"
                          : "border border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                      }`}
                    >
                      <Bell className="h-3.5 w-3.5" />
                      <span>
                        {waitlistMutation.isPending
                          ? "Đang cập nhật..."
                          : !user
                            ? "Đăng nhập để vào danh sách chờ"
                            : session.isOnWaitlist
                              ? "Đang trong danh sách chờ (Hủy)"
                              : "Nhận thông báo khi có chỗ trống"}
                      </span>
                    </button>
                    {session.waitlistCount > 0 && (
                      <p className="text-center text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        Hiện có {session.waitlistCount} người đang chờ chỗ trống
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {slotsLeft >= 2 && (
                      <div className="rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Số người đi cùng
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                            Đăng ký {1 + guestCount} chỗ
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {[0, 1, 2, 3].map((g) => {
                            const disabled = 1 + g > slotsLeft;
                            const active = guestCount === g;
                            return (
                              <button
                                key={g}
                                type="button"
                                disabled={disabled}
                                onClick={() => setGuestCount(g)}
                                className={`rounded-sm border py-1 text-[11px] font-semibold transition-colors tabular-nums ${
                                  active
                                    ? "border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950"
                                    : disabled
                                      ? "border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-300 cursor-not-allowed"
                                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-500"
                                }`}
                              >
                                {g === 0 ? "1 mình" : `+${g} bạn`}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          router.push(`/login?redirect=/sessions/${params.id}`);
                          return;
                        }
                        joinMutation.mutate();
                      }}
                      disabled={joinMutation.isPending || createDepositMutation.isPending}
                      className="w-full rounded-sm bg-emerald-700 hover:bg-emerald-800 py-2.5 text-xs font-semibold text-white transition-colors disabled:opacity-50"
                    >
                      {joinMutation.isPending || createDepositMutation.isPending
                        ? "Đang xử lý..."
                        : !user
                          ? "Đăng nhập để tham gia"
                          : session.depositRequired
                            ? guestCount > 0
                              ? `Tham gia (${1 + guestCount} người) & Đặt cọc`
                              : "Tham gia & Đặt cọc VietQR"
                            : guestCount > 0
                              ? `Tham gia buổi chơi (${1 + guestCount} người)`
                              : "Tham gia buổi chơi"}
                    </button>
                  </div>
                )
              ) : (
                <div className="space-y-2">
                  {isPending && session.depositRequired && !hasPaidDeposit ? (
                    <div className="p-2.5 rounded-sm bg-amber-50 dark:bg-amber-950/55 border border-amber-300 dark:border-amber-700/80 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                      <Clock className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        Bạn đã đăng ký slot tạm thời. Hãy bấm{" "}
                        <strong>Đặt cọc VietQR cho Host</strong> rồi chờ Chủ kèo xác nhận duyệt slot chính thức.
                      </span>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-sm bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-xs font-semibold text-emerald-900 dark:text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      <span>
                        {isPending
                          ? "Đang chờ Host xét duyệt"
                          : "Bạn đã có slot chính thức trong buổi chơi"}
                      </span>
                    </div>
                  )}

                  {session.depositRequired && !hasPaidDeposit && !canEdit && (() => {
                    const isFemaleUser = user?.gender === "female";
                    const femaleFree = Boolean(session.hasGenderPricing && isFemaleUser && (session.priceFemale === 0 || session.priceFemale === undefined));
                    const effectivePrice = session.hasGenderPricing && isFemaleUser
                      ? (session.priceFemale ?? 0)
                      : (session.price || 0);
                    const depAmount = femaleFree
                      ? 0
                      : Math.min(
                          session.depositAmount || 50000,
                          effectivePrice > 0 ? effectivePrice : session.depositAmount || 50000,
                        );

                    return (
                      <button
                        type="button"
                        onClick={() => createDepositMutation.mutate()}
                        disabled={createDepositMutation.isPending}
                        className={`w-full rounded-sm py-2.5 text-xs font-semibold text-white transition-colors flex items-center justify-center gap-2 ${
                          femaleFree
                            ? "bg-rose-600 hover:bg-rose-700"
                            : "bg-amber-600 hover:bg-amber-700"
                        }`}
                      >
                        <CreditCard className="h-4 w-4" />
                        <span>
                          {createDepositMutation.isPending
                            ? "Đang xử lý..."
                            : femaleFree
                              ? "Xác nhận giữ chỗ (Nữ 0đ)"
                              : `Đặt cọc VietQR (${depAmount.toLocaleString("vi-VN")}đ)`}
                        </span>
                      </button>
                    );
                  })()}

                  {session.depositRequired && hasPaidDeposit && (
                    <button
                      type="button"
                      onClick={() => setIsReceiptModalOpen(true)}
                      className="w-full rounded-sm border border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-950/60 py-2 text-xs font-semibold text-emerald-900 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                      <span>Xem xác nhận cọc P2P</span>
                    </button>
                  )}

                  {isJoined && !canEdit && (
                    <>
                      {!hasAttended ? (
                        <button
                          type="button"
                          onClick={() => setIsCheckInModalOpen(true)}
                          className="w-full rounded-sm bg-slate-900 dark:bg-slate-100 py-2.5 text-xs font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors flex items-center justify-center gap-2"
                        >
                          <MapPin className="h-4 w-4" />
                          <span>Check-in tại sân</span>
                        </button>
                      ) : (
                        <div className="p-2 text-center rounded-sm bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-xs font-semibold text-emerald-900 dark:text-emerald-300 flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                          <span>Đã check-in có mặt tại sân</span>
                        </div>
                      )}
                    </>
                  )}

                  {!canEdit && (isPastSession || session.status === "completed") && (
                    <button
                      type="button"
                      disabled={hasRatedHost}
                      onClick={() => setIsRatingModalOpen(true)}
                      className="w-full rounded-sm border border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/55 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
                    >
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      <span>
                        {hasRatedHost
                          ? "Đã gửi đánh giá buổi chơi"
                          : "Đánh giá buổi chơi & Host"}
                      </span>
                    </button>
                  )}

                  {!canEdit && !isPastSession && (
                    <button
                      type="button"
                      onClick={() => cancelBookingMutation.mutate()}
                      disabled={cancelBookingMutation.isPending}
                      className="w-full rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-700 dark:hover:text-rose-300 hover:border-rose-300 dark:hover:border-rose-700 transition-colors"
                    >
                      Hủy tham gia
                    </button>
                  )}

                  {!canEdit && session.depositRequired && (
                    <button
                      type="button"
                      onClick={() => setIsDisputeModalOpen(true)}
                      className="w-full rounded-sm border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/55 py-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors flex items-center justify-center gap-1"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>Báo cáo kèo ảo / Host vắng</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>Giao dịch P2P trực tiếp Host ↔ Người chơi · Nền tảng không thu giữ tiền</span>
            </p>
          </div>

          {/* Host Management Controls */}
          {canEdit && (
            <div className="rounded-sm border border-slate-300/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  Quản lý buổi chơi (Host)
                </span>
                <span className="rounded-sm bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 px-1.5 py-0.5 text-[9.5px] font-bold">
                  CHỦ KÈO
                </span>
              </div>

              <Link
                href={`/sessions/create?clone=${sessionId}`}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
              >
                <Repeat className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Nhân bản kèo cho tuần sau</span>
              </Link>

              <div className="rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1">
                  <KeyRound className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  Mã check-in cho khách đến sân:
                </span>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1 text-base font-bold tracking-widest text-slate-900 dark:text-slate-100 font-mono">
                    {session.checkInCode || "123456"}
                  </span>
                  <button
                    onClick={copyCheckInCode}
                    className="rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  >
                    {copiedCode ? "Đã chép" : "Sao chép"}
                  </button>
                </div>
              </div>

              <div className="rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1">
                  <Wallet className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  Tổng cọc P2P đã xác nhận:
                </span>
                <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
                  {(session.totalEscrowHeld || 0).toLocaleString("vi-VN")} đ
                </div>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Tiền cọc được người chơi chuyển thẳng vào STK ngân hàng của bạn.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPayoutModalOpen(true)}
                  disabled={
                    releasePayoutMutation.isPending ||
                    session.status === "completed" ||
                    session.escrowStatus === "paid_out" ||
                    session.escrowStatus === "disputed"
                  }
                  className="mt-2 w-full rounded-sm bg-emerald-700 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors disabled:opacity-50"
                >
                  {session.status === "completed" || session.escrowStatus === "paid_out"
                    ? "Đã hoàn tất buổi chơi"
                    : session.escrowStatus === "disputed"
                      ? "Đang có báo cáo vi phạm"
                      : "Đánh dấu hoàn tất buổi chơi"}
                </button>
              </div>

              {(session.players || []).filter((p: any) => p.status === "pending").length > 0 && (
                <div className="pt-1">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Chờ kiểm tra cọc &amp; duyệt ({(session.players || []).filter((p: any) => p.status === "pending").length})
                  </span>
                  <div className="mt-1.5 space-y-1.5">
                    {(session.players || [])
                      .filter((p: any) => p.status === "pending")
                      .map((p: any, idx: number) => (
                        <div
                          key={String(p.user?._id ?? p.user?.id ?? p.user ?? idx)}
                          className="flex items-center justify-between rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-2 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {p.user?.name ?? "Người chơi"}
                              {p.guestCount > 0 ? ` (+${p.guestCount} bạn)` : ""}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              Trình: {p.user?.skillLevel || "TB"}
                              {session.depositRequired ? " · Kiểm tra STK trước khi duyệt" : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() =>
                                respondMutation.mutate({
                                  userId: p.user?._id ?? p.user?.id ?? p.user,
                                  approve: true,
                                })
                              }
                              className="rounded-sm bg-emerald-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                            >
                              {session.depositRequired ? "Đã nhận & Duyệt" : "Duyệt"}
                            </button>
                            <button
                              onClick={() =>
                                respondMutation.mutate({
                                  userId: p.user?._id ?? p.user?.id ?? p.user,
                                  approve: false,
                                })
                              }
                              className="rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                            >
                              Từ chối
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 5. Mobile Floating Action Bar */}
      <div className="fixed bottom-0 inset-x-0 z-50 bg-white dark:bg-slate-900 border-t border-slate-300 dark:border-slate-700 px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3 lg:hidden">
        <div className="min-w-0">
          {session.hasGenderPricing && session.priceFemale !== undefined ? (
            <div className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
              <span className="text-slate-800 dark:text-slate-200">
                Nam {(session.price || 0) > 0 ? `${Math.round((session.price || 0) / 1000)}k` : "0k"}
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="text-rose-700 dark:text-rose-300">
                Nữ {(session.priceFemale || 0) > 0 ? `${Math.round((session.priceFemale || 0) / 1000)}k` : "0k"}
              </span>
            </div>
          ) : (
            <span className="text-base font-bold text-emerald-700 dark:text-emerald-400 leading-none tabular-nums">
              {(session.price || 0) > 0 ? `${(session.price || 0).toLocaleString("vi-VN")}đ` : "Chia sân"}
            </span>
          )}
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            {slotsLeft > 0 ? `Còn ${slotsLeft} chỗ trống` : "Đã hết chỗ"}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleChatClick}
            className="flex h-9 w-9 items-center justify-center rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
            title="Phòng Chat"
          >
            <MessageSquare className="h-4 w-4" />
          </button>

          {!myPlayer ? (
            isPastSession ? (
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 px-2">Đã kết thúc</span>
            ) : isFull ? (
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    router.push(`/login?redirect=/sessions/${params.id}`);
                    return;
                  }
                  waitlistMutation.mutate();
                }}
                disabled={waitlistMutation.isPending}
                className="inline-flex items-center gap-1 rounded-sm border border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 px-3 py-2 text-xs font-semibold text-white dark:text-slate-950 disabled:opacity-50"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>{session.isOnWaitlist ? "Đang chờ chỗ" : "Báo khi có chỗ"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    router.push(`/login?redirect=/sessions/${params.id}`);
                    return;
                  }
                  joinMutation.mutate();
                }}
                disabled={joinMutation.isPending || createDepositMutation.isPending}
                className="rounded-sm bg-emerald-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {joinMutation.isPending || createDepositMutation.isPending
                  ? "Đang xử lý..."
                  : !user
                    ? "Đăng nhập & Tham gia"
                    : session.depositRequired
                      ? "Tham gia & Đặt cọc"
                      : "Tham gia ngay"}
              </button>
            )
          ) : session.depositRequired && !hasPaidDeposit && !canEdit ? (
            <button
              type="button"
              onClick={() => createDepositMutation.mutate()}
              disabled={createDepositMutation.isPending}
              className="rounded-sm bg-amber-600 px-4 py-2 text-xs font-semibold text-white"
            >
              {createDepositMutation.isPending ? "Đang tạo QR..." : "Đặt cọc giữ chỗ"}
            </button>
          ) : isJoined && !hasAttended && !canEdit ? (
            <button
              type="button"
              onClick={() => setIsCheckInModalOpen(true)}
              className="rounded-sm bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
            >
              Check-in sân
            </button>
          ) : (
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-2 rounded-sm border border-emerald-200 dark:border-emerald-800/70">
              Đã giữ chỗ
            </span>
          )}
        </div>
      </div>

      {/* 6. Modals */}
      <PaymentQRModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        orderData={paymentOrderData}
        onConfirmPayment={async (orderCode, extra) => {
          const res = await paymentsApi.confirmPayment(orderCode, extra);
          const awaiting = res.data?.data?.awaitingHostConfirm;
          if (!awaiting) {
            triggerConfetti();
          } else {
            setNotice({
              type: "info",
              text:
                res.data?.data?.message ||
                "Đã báo Chủ kèo kiểm tra chuyển khoản và duyệt slot cho bạn!",
            });
          }
          sessionQuery.refetch();
        }}
      />

      <CheckInModal
        isOpen={isCheckInModalOpen}
        onClose={() => setIsCheckInModalOpen(false)}
        sessionTitle={session.title}
        venueName={session.venueName}
        onCheckIn={async (code) => {
          await paymentsApi.checkIn(params.id ?? "", code);
          triggerConfetti();
          sessionQuery.refetch();
        }}
      />

      <DisputeModal
        isOpen={isDisputeModalOpen}
        onClose={() => setIsDisputeModalOpen(false)}
        sessionId={params.id ?? ""}
        sessionTitle={session.title}
        onReportDispute={async (payload) => {
          await paymentsApi.reportDispute(payload);
          sessionQuery.refetch();
        }}
      />

      <DepositReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        session={session}
        player={myPlayer || {}}
        orderCode={paymentOrderData?.orderCode}
      />

      <PayoutConfirmModal
        isOpen={isPayoutModalOpen}
        onClose={() => setIsPayoutModalOpen(false)}
        totalEscrowHeld={session.totalEscrowHeld || 0}
        sessionTitle={session.title}
        hostBank={session.host?.bankAccount || user?.bankAccount}
        onConfirmPayout={async () => {
          await releasePayoutMutation.mutateAsync();
        }}
        onBankUpdated={() => {
          sessionQuery.refetch();
        }}
      />

      <RatingModal
        isOpen={isRatingModalOpen}
        onClose={() => setIsRatingModalOpen(false)}
        targetName={hostName}
        sessionTitle={session.title}
        onSubmit={async (payload) => {
          await ratingMutation.mutateAsync(payload);
        }}
      />
    </div>
  );
}
