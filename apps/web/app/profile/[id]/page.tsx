"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  AlertCircle,
  Award,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  LogOut,
  MapPin,
  Plus,
  Shield,
  ShieldCheck,
  Star,
  Trash2,
  Trophy,
  User,
  Users,
} from "lucide-react";
import { api, usersApi } from "@/lib/api";
import { MatchCard } from "@/components/cards/MatchCard";
import { SkillBadge } from "@/components/ui/SkillBadge";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuthStore } from "@/stores/auth-store";
import { signOutSession } from "@/lib/auth";
import { AvatarUploadModal } from "@/components/profile/AvatarUploadModal";
import { getDefaultAvatar } from "@/lib/badminton-avatars";
import { VIETNAM_PROVINCES, getDistricts } from "@/lib/vietnam-locations";
import { SKILL_OPTIONS } from "@/lib/skills";

const BANK_LIST = [
  { id: "MB", name: "MBBank (Quân Đội)" },
  { id: "VCB", name: "Vietcombank" },
  { id: "TCB", name: "Techcombank" },
  { id: "CTG", name: "VietinBank" },
  { id: "BIDV", name: "BIDV" },
  { id: "VPB", name: "VPBank" },
  { id: "ACB", name: "ACB" },
  { id: "TPB", name: "TPBank" },
  { id: "VBA", name: "Agribank" },
  { id: "OCB", name: "OCB" },
  { id: "SHB", name: "SHB" },
  { id: "HDB", name: "HDBank" },
  { id: "STB", name: "Sacombank" },
  { id: "VIB", name: "VIB" },
  { id: "MSB", name: "MSB (Hàng Hải)" },
];

export default function ProfilePage() {
  const params = useParams<{ id: string }>();
  const qc = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);

  const [activeTab, setActiveTab] = useState<"sessions" | "bank" | "edit">("sessions");
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: ["profile", params.id],
    queryFn: async () => {
      const response = await api.get(`/users/${params.id}`);
      return response.data.data.user;
    },
    enabled: Boolean(params.id),
  });

  const createdSessionsQuery = useQuery({
    queryKey: ["profile-sessions", params.id],
    queryFn: async () => {
      const response = await api.get("/sessions", {
        params: { host: params.id },
      });
      return response.data.data.sessions;
    },
    enabled: Boolean(params.id),
  });

  const user = profileQuery.data;
  const createdSessions = createdSessionsQuery.data ?? [];
  const currentUserId = currentUser?.id || (currentUser as any)?._id;
  const profileUserId = user?.id || user?._id || params.id;
  const isOwner = Boolean(
    currentUserId &&
      profileUserId &&
      String(currentUserId) === String(profileUserId),
  );

  // Bank Form State
  const [bankForm, setBankForm] = useState({
    bankId: "MB",
    bankName: "MBBank (Quân Đội)",
    accountNumber: "",
    accountHolder: "",
  });

  // Edit Profile Form State
  const [editForm, setEditForm] = useState({
    name: "",
    bio: "",
    gender: "male",
    skillLevel: "TB",
    dominantHand: "right",
    preferredPosition: "all-round",
    city: "Hồ Chí Minh",
    district: "",
  });

  useEffect(() => {
    if (user) {
      if (user.bankAccount) {
        setBankForm({
          bankId: user.bankAccount.bankId || "MB",
          bankName: user.bankAccount.bankName || "MBBank (Quân Đội)",
          accountNumber: user.bankAccount.accountNumber || "",
          accountHolder: user.bankAccount.accountHolder || "",
        });
      }
      setEditForm({
        name: user.name || "",
        bio: user.bio || "",
        gender: user.gender || "male",
        skillLevel: user.skillLevel || "TB",
        dominantHand: user.dominantHand || "right",
        preferredPosition: user.preferredPosition || "all-round",
        city: user.city || "Hồ Chí Minh",
        district: user.district || "",
      });
    }
  }, [user]);

  const updateBankMutation = useMutation({
    mutationFn: async () => {
      await usersApi.updateMe({ bankAccount: bankForm });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile", params.id] });
      setSuccessToast("Đã lưu thông tin tài khoản ngân hàng thành công!");
      setTimeout(() => setSuccessToast(null), 3500);
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      await usersApi.updateMe(editForm);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile", params.id] });
      if (currentUser) {
        useAuthStore.setState((s) => ({
          ...s,
          user: s.user ? { ...s.user, name: editForm.name, skillLevel: editForm.skillLevel } : null,
        }));
      }
      setSuccessToast("Cập nhật thông tin cá nhân thành công!");
      setTimeout(() => setSuccessToast(null), 3500);
      setActiveTab("sessions");
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      await usersApi.deactivateMe();
    },
    onSuccess: async () => {
      setIsDeleteModalOpen(false);
      await signOutSession();
    },
    onError: (err: any) => {
      setDeleteError(
        err?.response?.data?.message ||
          "Không thể xóa tài khoản lúc này. Vui lòng thử lại.",
      );
    },
  });

  if (profileQuery.isLoading) {
    return (
      <div className="mx-auto max-w-3xl py-20 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
        <p className="mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Đang tải hồ sơ tay vợt...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center shadow-xs">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
          Không tìm thấy hồ sơ người chơi
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Tài khoản này có thể đã bị xóa hoặc đường dẫn không chính xác.
        </p>
        <Link
          href="/explore"
          className="mt-4 inline-flex items-center gap-1.5 rounded-sm bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs"
        >
          <Compass className="h-4 w-4" />
          <span>Về trang Khám phá</span>
        </Link>
      </div>
    );
  }

  const avatarUrl = user.avatar || getDefaultAvatar(user.name, user.id, user.gender);
  const isVerifiedHost = user.isVerifiedHost || (user.hostedMatchesCount ?? 0) >= 3;
  const reputation = user.reputation ?? 100;
  const isLowReputation = reputation < 70;

  const positionLabel =
    user.preferredPosition === "front"
      ? "Bắt lưới & Tạt cầu"
      : user.preferredPosition === "back"
        ? "Đập cầu & Công sau"
        : "Công thủ toàn diện";

  const handLabel =
    user.dominantHand === "left"
      ? "Tay trái"
      : user.dominantHand === "ambidextrous"
        ? "Cả hai tay"
        : "Tay phải";

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-16 sm:space-y-5">
      {/* Toast Alert */}
      {successToast && (
        <div className="fixed top-16 right-4 z-50 flex items-center gap-2 rounded-sm border border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-slate-900 px-4 py-3 text-xs font-bold text-emerald-800 dark:text-emerald-300 shadow-xl animate-in slide-in-from-top-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>{successToast}</span>
        </div>
      )}

      {/* HERO PROFILE CARD */}
      <section className="overflow-hidden rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 shadow-xs">
        {/* Badminton Sport Banner */}
        <div className="relative h-28 w-full overflow-hidden bg-gradient-to-r from-emerald-800 via-teal-700 to-slate-900 sm:h-36">
          {/* Subtle decorative court pattern */}
          <div className="absolute inset-0 opacity-15">
            <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern
                  id="court-grid"
                  width="40"
                  height="40"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#court-grid)" />
            </svg>
          </div>

          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            {isVerifiedHost && (
              <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-700 px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                <ShieldCheck className="h-3 w-3" />
                Host uy tín
              </span>
            )}
          </div>
        </div>

        {/* Profile Info Row */}
        <div className="px-4 pb-4 sm:px-6 sm:pb-5">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            {/* Avatar & Basic Info */}
            <div className="flex items-end gap-3.5 -mt-12 sm:-mt-14">
              {/* Avatar Circle with edit button */}
              <div className="group relative h-24 w-24 sm:h-28 sm:w-28 aspect-square flex-shrink-0">
                <div className="relative h-full w-full overflow-hidden rounded-full border-4 border-white dark:border-slate-900 bg-slate-100 dark:bg-slate-800 shadow-md ring-1 ring-slate-200/80 dark:ring-slate-700">
                  <img
                    src={avatarUrl}
                    alt={user.name}
                    className="h-full w-full object-cover rounded-full aspect-square"
                  />

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => setIsAvatarModalOpen(true)}
                      title="Thay đổi ảnh đại diện"
                      className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 text-white opacity-0 transition-opacity sm:group-hover:opacity-100 active:opacity-100"
                    >
                      <Camera className="h-5 w-5" />
                      <span className="mt-0.5 text-[9px] font-bold">Đổi ảnh</span>
                    </button>
                  )}
                </div>

                {isOwner && (
                  <button
                    type="button"
                    onClick={() => setIsAvatarModalOpen(true)}
                    title="Đổi ảnh đại diện"
                    className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white dark:border-slate-900 bg-emerald-600 text-white shadow-md transition hover:bg-emerald-700 active:scale-95"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="min-w-0 pb-1">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-lg font-black text-slate-900 dark:text-slate-100 sm:text-2xl">
                    {user.name}
                  </h1>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <SkillBadge level={user.skillLevel ?? "TB"} />
                  {user.gender === "female" && (
                    <span className="inline-flex items-center rounded-sm bg-rose-50 dark:bg-rose-950/55 px-1.5 py-0.5 text-[10.5px] font-semibold text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70">
                      Nữ
                    </span>
                  )}
                  {user.gender === "male" && (
                    <span className="inline-flex items-center rounded-sm bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      Nam
                    </span>
                  )}
                  <span>·</span>
                  <span className="flex items-center gap-1 font-medium">
                    <MapPin className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    {[user.district, user.city].filter(Boolean).join(", ") ||
                      "Hồ Chí Minh"}
                  </span>
                </div>
              </div>
            </div>

            {/* Owner Actions */}
            {isOwner && (
              <div className="flex items-center gap-2 pt-1 sm:pt-0">
                <button
                  type="button"
                  onClick={() => setIsAvatarModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 shadow-2xs transition hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Camera className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Đổi ảnh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("edit")}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Sửa hồ sơ</span>
                </button>
              </div>
            )}
          </div>

          {/* Bio text */}
          {user.bio ? (
            <div className="mt-3 rounded-sm bg-slate-50 dark:bg-slate-800/70 p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300 border border-slate-100 dark:border-slate-800">
              "{user.bio}"
            </div>
          ) : isOwner ? (
            <div className="mt-3 rounded-sm border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 p-2.5 text-center text-xs text-slate-400 dark:text-slate-500">
              Bạn chưa có lời giới thiệu.{" "}
              <button
                type="button"
                onClick={() => setActiveTab("edit")}
                className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                Thêm ngay
              </button>
            </div>
          ) : null}

          {/* Sport Stats Counter Bar (4 metrics in 1 row) */}
          <div className="mt-4 grid grid-cols-4 gap-2 rounded-sm bg-slate-50/80 dark:bg-slate-800/80 p-2.5 border border-slate-100 dark:border-slate-800 sm:p-3">
            <div className="text-center">
              <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Trận đấu
              </div>
              <div className="mt-0.5 text-sm font-black text-slate-900 dark:text-slate-100 sm:text-base">
                {user.totalMatches ?? 0}
              </div>
            </div>
            <div className="text-center border-l border-slate-200/80 dark:border-slate-800">
              <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Đã Host
              </div>
              <div className="mt-0.5 text-sm font-black text-emerald-700 dark:text-emerald-400 sm:text-base">
                {createdSessions.length || user.hostedMatchesCount || 0}
              </div>
            </div>
            <div className="text-center border-l border-slate-200/80 dark:border-slate-800">
              <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Uy tín
              </div>
              <div
                className={`mt-0.5 text-sm font-black sm:text-base ${isLowReputation ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-slate-100"
                  }`}
              >
                {reputation}/100
              </div>
            </div>
            <div className="text-center border-l border-slate-200/80 dark:border-slate-800">
              <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Đánh giá
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-0.5 text-sm font-black text-amber-600 dark:text-amber-400 sm:text-base">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span>{user.rating?.toFixed(1) ?? "5.0"}</span>
              </div>
            </div>
          </div>

          {/* Badminton Playstyle Specs Pill Bar */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="rounded-sm bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-800 dark:text-slate-200">
              Tay thuận: {handLabel}
            </span>
            <span className="rounded-sm bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-800 dark:text-slate-200">
              Lối đánh: {positionLabel}
            </span>
          </div>
        </div>
      </section>

      {/* INTERACTIVE NAVIGATION TABS */}
      <div className="flex items-center gap-1.5 border-b border-slate-200/90 dark:border-slate-700/90 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("sessions")}
          className={`flex items-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-bold transition ${activeTab === "sessions"
            ? "bg-emerald-600 text-white shadow-xs"
            : "border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
        >
          <Trophy className="h-3.5 w-3.5" />
          <span>Kèo đã tổ chức</span>
          <span
            className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${activeTab === "sessions"
              ? "bg-white/20 text-white"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}
          >
            {createdSessions.length}
          </span>
        </button>

        {isOwner && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab("bank")}
              className={`flex items-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-bold transition ${activeTab === "bank"
                ? "bg-emerald-600 text-white shadow-xs"
                : "border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Tài khoản nhận tiền Host</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("edit")}
              className={`flex items-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-bold transition ${activeTab === "edit"
                ? "bg-emerald-600 text-white shadow-xs"
                : "border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Sửa hồ sơ & Cài đặt</span>
            </button>
          </>
        )}
      </div>

      {/* TAB CONTENT 1: BUỔI CHƠI ĐÃ TẠO */}
      {activeTab === "sessions" && (
        <section className="space-y-3">
          {createdSessionsQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-32 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xs animate-pulse"
                />
              ))}
            </div>
          ) : createdSessions.length > 0 ? (
            <div className="grid gap-3">
              {createdSessions.map((session: any) => (
                <MatchCard
                  key={session.id ?? session._id ?? session.slug}
                  session={session}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-8 text-center shadow-xs sm:p-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-sm bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <Trophy className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                Chưa tổ chức buổi chơi nào
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                {isOwner
                  ? "Tạo buổi chơi đầu tiên để kết nối các bạn lông thủ phong trào tại khu vực của bạn!"
                  : "Người chơi này hiện chưa đăng lịch tổ chức buổi cầu lông nào."}
              </p>
              {isOwner && (
                <div className="mt-4">
                  <Link
                    href="/sessions/create"
                    className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tạo kèo giao lưu ngay</span>
                  </Link>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB CONTENT 2: TÀI KHOẢN NGÂN HÀNG HOST (isOwner only) */}
      {isOwner && activeTab === "bank" && (
        <RequireAuth>
          <section className="rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-4 shadow-xs sm:p-5 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-emerald-100 dark:bg-emerald-950/75 text-emerald-700 dark:text-emerald-400">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                  Tài khoản ngân hàng nhận tiền cọc & chia sân
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Dùng để tạo mã VietQR chuyển khoản trực tiếp (P2P) từ người chơi tới tài khoản của bạn khi bạn mở kèo có cọc. Nền tảng không thu giữ tiền hộ.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Ngân hàng thụ hưởng:
                </label>
                <select
                  value={bankForm.bankId}
                  onChange={(e) => {
                    const selected = BANK_LIST.find((b) => b.id === e.target.value);
                    setBankForm((p) => ({
                      ...p,
                      bankId: e.target.value,
                      bankName: selected?.name || e.target.value,
                    }));
                  }}
                  className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800"
                >
                  {BANK_LIST.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Số tài khoản:
                </label>
                <input
                  type="text"
                  value={bankForm.accountNumber}
                  onChange={(e) =>
                    setBankForm((p) => ({ ...p, accountNumber: e.target.value }))
                  }
                  placeholder="Ví dụ: 0988888888"
                  className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Tên chủ tài khoản (Viết hoa không dấu):
                </label>
                <input
                  type="text"
                  value={bankForm.accountHolder}
                  onChange={(e) =>
                    setBankForm((p) => ({
                      ...p,
                      accountHolder: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="Ví dụ: NGUYEN VAN A"
                  className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Thông tin được dùng để tạo mã VietQR P2P trực tiếp tới bạn.
              </span>
              <button
                type="button"
                disabled={updateBankMutation.isPending}
                onClick={() => updateBankMutation.mutate()}
                className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95 disabled:opacity-50"
              >
                {updateBankMutation.isPending ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Lưu tài khoản</span>
                  </>
                )}
              </button>
            </div>
          </section>
        </RequireAuth>
      )}

      {/* TAB CONTENT 3: CHỈNH SỬA HỒ SƠ & CÀI ĐẶT (isOwner only) */}
      {isOwner && activeTab === "edit" && (
        <RequireAuth>
          <section className="rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-4 shadow-xs sm:p-5 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-emerald-100 dark:bg-emerald-950/75 text-emerald-700 dark:text-emerald-400">
                <Edit3 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                  Chỉnh sửa thông tin cá nhân
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Cập nhật tên, trình độ và phong cách thi đấu cầu lông của bạn.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-sm border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 p-3">
                <div className="flex items-center gap-3">
                  <img
                    src={avatarUrl}
                    alt={user.name}
                    className="h-12 w-12 rounded-full object-cover border-2 border-white dark:border-slate-800 shadow-xs"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Ảnh đại diện cá nhân
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tải ảnh từ điện thoại hoặc chọn mẫu CLVL
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAvatarModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Đổi ảnh</span>
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Tên hiển thị:
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Giới thiệu bản thân (Bio):
                </label>
                <textarea
                  rows={2}
                  value={editForm.bio}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, bio: e.target.value }))
                  }
                  placeholder="Chia sẻ kinh nghiệm chơi cầu lông, sở thích hoặc thói quen..."
                  className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 p-2.5 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Giới tính:
                  </label>
                  <select
                    value={editForm.gender}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, gender: e.target.value }))
                    }
                    className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 cursor-pointer"
                  >
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                    <option value="prefer_not_say">Khác / Ẩn</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Trình độ:
                  </label>
                  <select
                    value={editForm.skillLevel}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, skillLevel: e.target.value }))
                    }
                    className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 cursor-pointer"
                  >
                    {Array.from(new Set(SKILL_OPTIONS.map((s) => s.group))).map((group) => (
                      <optgroup key={group} label={group}>
                        {SKILL_OPTIONS.filter((s) => s.group === group).map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.value} · {s.desc}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Tay thuận:
                  </label>
                  <select
                    value={editForm.dominantHand}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, dominantHand: e.target.value }))
                    }
                    className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800"
                  >
                    <option value="right">Tay phải</option>
                    <option value="left">Tay trái</option>
                    <option value="ambidextrous">Cả hai tay</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Vị trí ưa thích:
                  </label>
                  <select
                    value={editForm.preferredPosition}
                    onChange={(e) =>
                      setEditForm((p) => ({
                        ...p,
                        preferredPosition: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800"
                  >
                    <option value="all-round">Công thủ toàn diện</option>
                    <option value="front">Bắt lưới & Tạt cầu</option>
                    <option value="back">Đập cầu & Công sau</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Tỉnh / Thành phố:
                  </label>
                  <select
                    value={editForm.city}
                    onChange={(e) => {
                      const newCity = e.target.value;
                      const dists = getDistricts(newCity);
                      setEditForm((p) => ({
                        ...p,
                        city: newCity,
                        district: dists[0] || "",
                      }));
                    }}
                    className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 cursor-pointer"
                  >
                    <optgroup label="Thành phố lớn">
                      {VIETNAM_PROVINCES.filter((p) => p.isHot).map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Tỉnh thành khác">
                      {VIETNAM_PROVINCES.filter((p) => !p.isHot).map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Quận / Huyện thường chơi:
                </label>
                <div className="relative mt-1">
                  <input
                    type="text"
                    list="profile-district-options"
                    value={editForm.district}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, district: e.target.value }))
                    }
                    placeholder="Chọn hoặc nhập quận/huyện..."
                    className="w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800"
                  />
                  <datalist id="profile-district-options">
                    {getDistricts(editForm.city).map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={updateProfileMutation.isPending}
                onClick={() => updateProfileMutation.mutate()}
                className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95 disabled:opacity-50"
              >
                {updateProfileMutation.isPending ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Lưu thay đổi</span>
                  </>
                )}
              </button>
            </div>

            {/* Logout Action */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Đăng xuất khỏi phiên làm việc hiện tại
              </span>
              <button
                type="button"
                onClick={signOutSession}
                className="inline-flex items-center gap-1.5 rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 transition hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Đăng xuất</span>
              </button>
            </div>

            {/* Danger Zone: Delete Account & Personal Data */}
            <div className="rounded-sm border border-rose-200 dark:border-rose-800/70 bg-rose-50/50 dark:bg-rose-950/45 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="text-xs font-extrabold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa tài khoản &amp; dữ liệu cá nhân</span>
                </h3>
                <p className="text-[11px] text-rose-700/80 dark:text-rose-300/80 leading-relaxed">
                  Vô hiệu hóa tài khoản vĩnh viễn và xóa sạch email, số điện thoại, ảnh đại diện, thông tin ngân hàng của bạn khỏi hệ thống.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmText("");
                  setDeleteError(null);
                  setIsDeleteModalOpen(true);
                }}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-sm border border-rose-300 dark:border-rose-700/80 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white transition active:scale-95"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Xóa tài khoản</span>
              </button>
            </div>
          </section>
        </RequireAuth>
      )}

      {/* DELETE ACCOUNT CONFIRMATION MODAL */}
      {isDeleteModalOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setIsDeleteModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-sm border border-rose-200 dark:border-rose-800/70 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <Trash2 className="h-5 w-5" />
              <span className="text-xs font-extrabold uppercase tracking-wider">
                Xác nhận xóa tài khoản
              </span>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-black text-slate-900 dark:text-slate-100">
                Bạn chắc chắn muốn xóa tài khoản &amp; dữ liệu cá nhân?
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Hành động này <strong>không thể hoàn tác</strong>. Toàn bộ email, số điện thoại, ảnh đại diện, lời giới thiệu và tài khoản ngân hàng của bạn sẽ bị xóa sạch và ẩn danh hóa ngay lập tức.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                Nhập chữ <span className="font-mono text-rose-600 dark:text-rose-400">XOA</span> để xác nhận:
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Nhập XOA"
                className="w-full rounded-sm border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold uppercase text-slate-900 dark:text-slate-100 outline-none focus:border-rose-500"
              />
            </div>

            {deleteError && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{deleteError}</p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 rounded-sm border border-slate-200 dark:border-slate-700 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={
                  deleteConfirmText.trim().toUpperCase() !== "XOA" ||
                  deleteAccountMutation.isPending
                }
                onClick={() => deleteAccountMutation.mutate()}
                className="flex-1 rounded-sm bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-40 transition"
              >
                {deleteAccountMutation.isPending
                  ? "Đang xóa..."
                  : "Xóa vĩnh viễn"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AVATAR UPLOAD & CROP MODAL */}
      <AvatarUploadModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        currentAvatar={avatarUrl}
        userName={user.name}
        onSuccess={(newAvatarUrl) => {
          qc.invalidateQueries({ queryKey: ["profile", params.id] });
          if (currentUser) {
            useAuthStore.setState((s) => ({
              ...s,
              user: s.user ? { ...s.user, avatar: newAvatarUrl } : null,
            }));
          }
          setSuccessToast("Đã cập nhật ảnh đại diện mới thành công!");
          setTimeout(() => setSuccessToast(null), 3500);
        }}
      />
    </div>
  );
}
