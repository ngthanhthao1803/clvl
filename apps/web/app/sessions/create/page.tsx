"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { MatchCard } from "@/components/cards/MatchCard";
import { MapWrapper } from "@/components/map/MapWrapper";
import { DualSkillRangeSlider } from "@/components/ui/DualSkillRangeSlider";
import { api, sessionsApi, usersApi, venuesApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import {
  DEFAULT_BADMINTON_COVER,
  compressCoverImageFile,
  resolveCoverImage,
} from "@/lib/badminton-covers";
import {
  VIETNAM_PROVINCES,
  getDistricts,
  resolveLocationCoords,
} from "@/lib/vietnam-locations";
import { toast } from "@/stores/toast-store";

type SessionFormState = {
  title: string;
  venueName: string;
  venueId?: string;
  district: string;
  city: string;
  datetime: string;
  duration: number;
  courtNumber: string;
  shuttlecock: string;
  contactPhone: string;
  skillRequirements: string[];
  maxPlayers: number;
  matchType: string;
  price: number;
  hasGenderPricing: boolean;
  priceFemale: number;
  priceSplit: boolean;
  depositRequired: boolean;
  depositAmount: number;
  cancelPolicyHours: number;
  notes: string;
  coverImage?: string;
  latitude?: number;
  longitude?: number;
  googleMapsUrl?: string;
};

type VenueSuggestion = {
  id?: string;
  _id?: string;
  name: string;
  address: string;
  district: string;
  city: string;
  latitude?: number;
  longitude?: number;
  googleMapsUrl?: string;
};

const MATCH_TYPES = [
  {
    value: "doubles",
    title: "Đôi",
    sub: "4 - 8 người",
    icon: "2v2",
  },
  {
    value: "mixed doubles",
    title: "Đôi Nam Nữ",
    sub: "Hỗn hợp",
    icon: "Nam/Nữ",
  },
  {
    value: "singles",
    title: "Đơn",
    sub: "1 vs 1",
    icon: "1v1",
  },
];

const TITLE_SUGGESTIONS = [
  "Giao lưu phong trào tối nay",
  "Tuyển đôi nam / nữ trình TB-TB+",
  "Kèo sáng rèn thể lực & giao lưu",
  "Kèo vui vẻ chào đón Newbie & Yếu+",
];

const DURATION_OPTIONS = [
  { minutes: 90, label: "1.5 giờ" },
  { minutes: 120, label: "2 giờ" },
  { minutes: 150, label: "2.5 giờ" },
  { minutes: 180, label: "3 giờ" },
];

const SHUTTLECOCK_PRESETS = [
  "Thành Công",
  "Hải Yến",
  "VinaStar",
  "Yonex",
  "Cầu nhựa",
];

const NOTE_TAGS = [
  "Đã có nước khoáng / trà đá",
  "Đến sớm 10p khởi động",
  "Giao lưu vui vẻ, hòa đồng",
  "Có bãi đỗ xe máy & ô tô",
];

const CANCEL_POLICIES = [
  {
    hours: 6,
    label: "Trước 6h",
    desc: "Linh hoạt",
  },
  {
    hours: 12,
    label: "Trước 12h",
    desc: "Khuyên dùng",
    popular: true,
  },
  {
    hours: 24,
    label: "Trước 24h",
    desc: "Chắc chắn",
  },
];

function toDateTimeLocalValue(value: string | Date | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hours = `${date.getHours()}`.padStart(2, "0");
  const minutes = `${date.getMinutes()}`.padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function getPresetDateTime(
  type:
    | "tonight_18"
    | "tonight_1930"
    | "tomorrow_1930"
    | "sun_08",
) {
  const d = new Date();
  if (type === "tonight_18") {
    d.setHours(18, 0, 0, 0);
  } else if (type === "tonight_1930") {
    d.setHours(19, 30, 0, 0);
  } else if (type === "tomorrow_1930") {
    d.setDate(d.getDate() + 1);
    d.setHours(19, 30, 0, 0);
  } else if (type === "sun_08") {
    const day = d.getDay();
    const diff = (7 - day) % 7 || 7;
    d.setDate(d.getDate() + diff);
    d.setHours(8, 0, 0, 0);
  }
  return toDateTimeLocalValue(d);
}

function shiftDateTimeToNextWeek(value: string | Date | undefined) {
  if (!value) return getPresetDateTime("tomorrow_1930");
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return getPresetDateTime("tomorrow_1930");
  const now = Date.now();
  d.setDate(d.getDate() + 7);
  while (d.getTime() <= now) {
    d.setDate(d.getDate() + 7);
  }
  return toDateTimeLocalValue(d);
}

const emptyForm: SessionFormState = {
  title: "",
  venueName: "",
  district: "",
  city: "Hồ Chí Minh",
  datetime: "",
  duration: 120,
  courtNumber: "",
  shuttlecock: "",
  contactPhone: "",
  skillRequirements: ["TBY", "TBY+", "TB-", "TB", "TB+"],
  maxPlayers: 8,
  matchType: "doubles",
  price: 0,
  hasGenderPricing: false,
  priceFemale: 50000,
  priceSplit: true,
  depositRequired: false,
  depositAmount: 50000,
  cancelPolicyHours: 12,
  notes: "",
  coverImage: "",
};

function CreateSessionForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const editSessionId = searchParams.get("edit");
  const cloneSessionId = searchParams.get("clone");
  const sourceSessionId = editSessionId || cloneSessionId;
  const isCloning = Boolean(cloneSessionId && !editSessionId);
  const submitLockRef = useRef(false);
  const coverFileInputRef = useRef<HTMLInputElement>(null);

  const currentUser = useAuthStore((s) => s.user);
  const [hostBank, setHostBank] = useState({
    bankId: currentUser?.bankAccount?.bankId || "MB",
    bankName: currentUser?.bankAccount?.bankName || "MBBank (Ngân hàng Quân Đội)",
    accountNumber: currentUser?.bankAccount?.accountNumber || "",
    accountHolder: currentUser?.bankAccount?.accountHolder || "",
  });

  useEffect(() => {
    if (currentUser?.bankAccount?.accountNumber) {
      setHostBank({
        bankId: currentUser.bankAccount.bankId || "MB",
        bankName: currentUser.bankAccount.bankName || "MBBank (Ngân hàng Quân Đội)",
        accountNumber: currentUser.bankAccount.accountNumber || "",
        accountHolder: currentUser.bankAccount.accountHolder || "",
      });
    }
  }, [currentUser?.bankAccount]);

  const [form, setForm] = useState<SessionFormState>(emptyForm);
  const [selectedVenue, setSelectedVenue] = useState<VenueSuggestion | null>(null);
  const [formHydrated, setFormHydrated] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [coverUploadError, setCoverUploadError] = useState<string | null>(null);
  const [isOptionsOpen, setIsOptionsOpen] = useState(true);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(true);

  // Hydrate venue from URL query parameters when arriving from "Tạo kèo tại sân này" on the Map
  useEffect(() => {
    if (sourceSessionId || !searchParams) return;
    const qVenueName = searchParams.get("venueName");
    const qVenueId = searchParams.get("venueId");
    const qDistrict = searchParams.get("district");
    const qCity = searchParams.get("city");
    const qLat = searchParams.get("lat");
    const qLng = searchParams.get("lng");

    if (qVenueName) {
      const parsedLat = qLat ? Number(qLat) : undefined;
      const parsedLng = qLng ? Number(qLng) : undefined;
      setForm((prev) => ({
        ...prev,
        venueName: qVenueName,
        venueId: qVenueId || undefined,
        district: qDistrict || prev.district,
        city: qCity || prev.city,
        latitude: !Number.isNaN(parsedLat as number) ? parsedLat : prev.latitude,
        longitude: !Number.isNaN(parsedLng as number)
          ? parsedLng
          : prev.longitude,
      }));
      setSelectedVenue({
        id: qVenueId || undefined,
        name: qVenueName,
        address: `${qDistrict || ""}, ${qCity || "Hồ Chí Minh"}`,
        district: qDistrict || "",
        city: qCity || "Hồ Chí Minh",
        latitude: !Number.isNaN(parsedLat as number) ? parsedLat : undefined,
        longitude: !Number.isNaN(parsedLng as number) ? parsedLng : undefined,
      });
    }
  }, [editSessionId, searchParams]);

  const handleCoverFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingCover(true);
      setFormError(null);
      setCoverUploadError(null);
      const compressedDataUrl = await compressCoverImageFile(file);
      setForm((prev) => ({ ...prev, coverImage: compressedDataUrl }));
      toast.success(
        "Đã tải hình ảnh lên!",
        "Hình ảnh đã được tối ưu sắc nét cho buổi chơi.",
      );
    } catch (err: any) {
      const msg = err?.message || "Không thể tải hình ảnh lên.";
      setCoverUploadError(msg);
      toast.error("Không thể tải ảnh", msg);
    } finally {
      setIsUploadingCover(false);
      if (coverFileInputRef.current) {
        coverFileInputRef.current.value = "";
      }
    }
  };

  const venueSearch = form.venueName.trim();

  const venuesQuery = useQuery({
    queryKey: ["venue-search", venueSearch],
    queryFn: async () => {
      const response = await venuesApi.listVenues({
        q: venueSearch,
        limit: 8,
      });
      return response.data.data.venues as VenueSuggestion[];
    },
    enabled:
      venueSearch.length >= 1 &&
      (!selectedVenue || form.venueName !== selectedVenue.name),
    staleTime: 10_000,
  });

  const venueSuggestions = venuesQuery.data ?? [];

  const selectVenueSuggestion = (venue: VenueSuggestion) => {
    setForm((previous) => ({
      ...previous,
      venueName: venue.name,
      venueId: venue.id ?? venue._id,
      district: venue.district || previous.district,
      city: venue.city || previous.city,
      latitude: venue.latitude ?? previous.latitude,
      longitude: venue.longitude ?? previous.longitude,
      googleMapsUrl: venue.googleMapsUrl ?? previous.googleMapsUrl,
    }));
    setSelectedVenue(venue);
  };

  const editingSessionQuery = useQuery({
    queryKey: ["session-edit", sourceSessionId],
    queryFn: async () => {
      const response = await api.get(`/sessions/${sourceSessionId}`);
      return response.data.data.session;
    },
    enabled: Boolean(sourceSessionId),
  });

  useEffect(() => {
    if (!sourceSessionId || formHydrated || !editingSessionQuery.data) {
      return;
    }

    const session = editingSessionQuery.data;
    setForm({
      title: session.title ?? "",
      venueName: session.venueName ?? "",
      venueId: session.venue?._id ?? session.venue?.id ?? undefined,
      district: session.district ?? "",
      city: session.city ?? "Hồ Chí Minh",
      datetime: isCloning
        ? shiftDateTimeToNextWeek(session.datetime)
        : toDateTimeLocalValue(session.datetime),
      duration: Number(session.duration) || 120,
      courtNumber: session.courtNumber ? String(session.courtNumber) : "",
      shuttlecock: session.shuttlecock ?? "",
      contactPhone: session.contactPhone ?? "",
      skillRequirements:
        session.skillRequirements ??
        (session.skillRequirement ? [session.skillRequirement] : ["TB"]),
      maxPlayers: session.maxPlayers ?? 8,
      matchType: session.matchType ?? "doubles",
      price: session.price ?? 0,
      hasGenderPricing: Boolean(session.hasGenderPricing),
      priceFemale: session.priceFemale ?? 50000,
      priceSplit: (session.price ?? 0) === 0,
      depositRequired: Boolean(session.depositRequired),
      depositAmount: session.depositAmount ?? 50000,
      cancelPolicyHours: session.cancelPolicyHours ?? 12,
      notes: session.notes ?? "",
      coverImage: session.coverImage ?? session.imageUrl ?? session.image ?? "",
      latitude: session.latitude ?? session.venue?.latitude,
      longitude: session.longitude ?? session.venue?.longitude,
      googleMapsUrl: session.googleMapsUrl ?? session.venue?.googleMapsUrl ?? "",
    });

    if (session.notes || session.coverImage || session.contactPhone) {
      setIsOptionsOpen(true);
    }

    setFormHydrated(true);
  }, [sourceSessionId, isCloning, editingSessionQuery.data, formHydrated]);

  const isEditing = Boolean(editSessionId);
  const isLoadingEditSession =
    Boolean(sourceSessionId) && editingSessionQuery.isLoading;

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!form.title.trim()) {
        throw new Error("Vui lòng nhập tên buổi chơi.");
      }
      if (!form.venueName.trim()) {
        throw new Error("Vui lòng chọn hoặc nhập tên sân cầu lông.");
      }
      if (!form.district.trim()) {
        throw new Error("Vui lòng nhập quận / huyện của sân.");
      }
      if (!form.datetime) {
        throw new Error("Vui lòng chọn ngày & giờ tổ chức.");
      }
      if (form.skillRequirements.length === 0) {
        throw new Error("Vui lòng chọn ít nhất một mức trình độ yêu cầu.");
      }

      if (form.depositRequired) {
        if (!hostBank.accountNumber.trim() || !hostBank.accountHolder.trim()) {
          throw new Error(
            "Vui lòng nhập số tài khoản ngân hàng và tên chủ tài khoản của bạn để người chơi quét mã VietQR chuyển cọc trực tiếp.",
          );
        }
        // Lưu thông tin tài khoản nhận cọc trực tiếp của Host vào hồ sơ
        if (
          hostBank.accountNumber.trim() !==
            (currentUser?.bankAccount?.accountNumber || "").trim() ||
          hostBank.accountHolder.trim().toUpperCase() !==
            (currentUser?.bankAccount?.accountHolder || "").trim().toUpperCase() ||
          hostBank.bankId !== (currentUser?.bankAccount?.bankId || "")
        ) {
          const cleanBank = {
            bankId: hostBank.bankId,
            bankName: hostBank.bankName,
            accountNumber: hostBank.accountNumber.trim(),
            accountHolder: hostBank.accountHolder.trim().toUpperCase(),
          };
          await usersApi.updateMe({ bankAccount: cleanBank });
          useAuthStore.setState((s) => ({
            ...s,
            user: s.user ? { ...s.user, bankAccount: cleanBank } : null,
          }));
        }
      }

      const resolvedCover = resolveCoverImage(form.coverImage);
      const [fallbackLat, fallbackLng] = resolveLocationCoords(
        form.district,
        form.city,
        form.venueName,
      );
      const finalLat =
        typeof form.latitude === "number" && !Number.isNaN(form.latitude)
          ? form.latitude
          : fallbackLat;
      const finalLng =
        typeof form.longitude === "number" && !Number.isNaN(form.longitude)
          ? form.longitude
          : fallbackLng;

      const payload = {
        ...form,
        duration: Number(form.duration) || 120,
        courtNumber: form.courtNumber.trim(),
        shuttlecock: form.shuttlecock.trim(),
        contactPhone: form.contactPhone.trim(),
        latitude: finalLat,
        longitude: finalLng,
        coverImage: resolvedCover,
        datetime: form.datetime
          ? new Date(form.datetime).toISOString()
          : form.datetime,
        price: form.priceSplit ? 0 : Number(form.price) || 0,
        hasGenderPricing: !form.priceSplit && Boolean(form.hasGenderPricing),
        priceFemale:
          !form.priceSplit && form.hasGenderPricing
            ? Number(form.priceFemale) || 0
            : 0,
        depositAmount: form.depositRequired
          ? Number(form.depositAmount) || 50000
          : 0,
      };

      const response = editSessionId
        ? await sessionsApi.updateSession(editSessionId, payload)
        : await api.post("/sessions", payload);

      return response.data.data.session;
    },
    onMutate: () => {
      submitLockRef.current = true;
      setFormError(null);
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Đã có lỗi xảy ra khi tạo buổi chơi. Vui lòng thử lại.";
      setFormError(msg);
      toast.error("Không thể lưu buổi chơi", msg);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    onSuccess: async (session) => {
      const sessionId =
        session?.id ?? session?._id ?? session?.slug ?? editSessionId;
      await queryClient.invalidateQueries({ queryKey: ["session"] });
      await queryClient.invalidateQueries({ queryKey: ["sessions"] });
      await queryClient.invalidateQueries({ queryKey: ["session-edit"] });
      if (sessionId) {
        router.replace(`/sessions/${sessionId}`);
        return;
      }
      router.replace("/");
    },
    onSettled: () => {
      submitLockRef.current = false;
    },
  });

  // Live preview session mock object
  const previewSession = useMemo(() => {
    return {
      id: editSessionId || "preview-id",
      title: form.title.trim() || "Buổi giao lưu cầu lông",
      venueName: form.venueName.trim() || "Sân Cầu Lông (Chưa chọn)",
      district: form.district.trim() || "Hồ Chí Minh",
      city: form.city.trim() || "Hồ Chí Minh",
      datetime: form.datetime || new Date().toISOString(),
      duration: form.duration || 120,
      courtNumber: form.courtNumber.trim() || undefined,
      shuttlecock: form.shuttlecock.trim() || undefined,
      currentPlayers: 1,
      currentPlayersCount: 1,
      maxPlayers: form.maxPlayers || 8,
      skillRequirements:
        form.skillRequirements.length > 0
          ? form.skillRequirements
          : ["TB"],
      matchType: form.matchType,
      price: form.priceSplit ? 0 : Number(form.price) || 0,
      hasGenderPricing: !form.priceSplit && Boolean(form.hasGenderPricing),
      priceFemale:
        !form.priceSplit && form.hasGenderPricing
          ? Number(form.priceFemale) || 0
          : 0,
      depositRequired: form.depositRequired,
      depositAmount: form.depositAmount,
      status: "open",
      coverImage: form.coverImage,
      notes: form.notes,
    };
  }, [form, editSessionId]);

  if (isLoadingEditSession) {
    return (
      <RequireAuth>
        <div className="mx-auto max-w-xl py-16 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
          <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-400">
            Đang tải thông tin buổi chơi...
          </p>
        </div>
      </RequireAuth>
    );
  }

  return (
    <RequireAuth>
      <div className="mx-auto max-w-5xl space-y-4 pb-16 sm:space-y-6 sm:pb-24">
        {/* Top Header: Compact & Mobile-friendly */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 sm:pb-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
                {isEditing
                  ? "Chỉnh sửa buổi cầu lông"
                  : isCloning
                    ? "Nhân bản kèo tuần sau"
                    : "Tạo kèo cầu lông mới"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile preview toggle button */}
            <button
              type="button"
              onClick={() => setShowMobilePreview((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800 lg:hidden"
            >
              {showMobilePreview ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>Ẩn thẻ</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Xem trước</span>
                </>
              )}
            </button>

            <span className="hidden items-center gap-1 rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
              VietQR P2P trực tiếp
            </span>
          </div>
        </div>

        {isCloning && (
          <div className="flex items-center gap-2 rounded-sm border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/60 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-300">
            <Clock className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span>
              Đã sao chép toàn bộ thông tin kèo cũ và tự động dời lịch sang tuần tới. Bạn có thể kiểm tra lại ngày giờ rồi bấm đăng ngay.
            </span>
          </div>
        )}

        {formError && (
          <div className="flex items-center gap-2.5 rounded-sm border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/55 p-3 text-xs text-rose-800 dark:text-rose-300 sm:p-3.5 sm:text-sm">
            <AlertCircle className="h-4 w-4 flex-shrink-0 text-rose-600 dark:text-rose-400 sm:h-5 sm:w-5" />
            <span className="font-medium">{formError}</span>
          </div>
        )}

        {/* Mobile Live Preview Drawer (Collapsible) */}
        {showMobilePreview && (
          <div className="rounded-sm border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/45 p-3 shadow-xs lg:hidden">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-300">
              <span className="flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                Thẻ hiển thị thực tế
              </span>
              <button
                type="button"
                onClick={() => setShowMobilePreview(false)}
                className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
              >
                Đóng
              </button>
            </div>
            <MatchCard session={previewSession as any} />
          </div>
        )}

        {/* Form & Desktop Preview Split */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Main Form: 7 to 8 cols on Desktop */}
          <div className="lg:col-span-7 xl:col-span-8">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (submitLockRef.current || createMutation.isPending) return;
                createMutation.mutate();
              }}
              className="space-y-4 sm:space-y-5"
            >
              {/* CARD 1: SÂN & THỜI GIAN & THỂ THỨC */}
              <section className="rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-4 shadow-xs sm:rounded-sm sm:p-5">
                <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-sm bg-emerald-100 dark:bg-emerald-950/75 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    1
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                      Thông tin sân & Thời gian
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                      Thể thức thi đấu, địa điểm sân và lịch đánh
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 space-y-3.5 sm:mt-4 sm:space-y-4">
                  {/* Match Type (Compact Segmented Tabs) */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Hình thức thi đấu
                    </label>
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-sm bg-slate-100 dark:bg-slate-800 p-1">
                      {MATCH_TYPES.map((type) => {
                        const isSelected = form.matchType === type.value;
                        return (
                          <button
                            key={type.value}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                matchType: type.value,
                              }))
                            }
                            className={`flex flex-col items-center justify-center rounded-sm py-1.5 transition-all sm:py-2 ${isSelected
                              ? "bg-white dark:bg-slate-900 text-emerald-950 dark:text-emerald-200 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700 font-bold"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/50 dark:hover:bg-slate-700/50"
                              }`}
                          >
                            <span className="text-base">{type.icon}</span>
                            <span className="text-xs">{type.title}</span>
                            <span className="text-[9.5px] text-slate-400 dark:text-slate-500 font-normal">
                              {type.sub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Title */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Tên buổi chơi <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500">
                        {form.title.length}/120
                      </span>
                    </div>
                    <input
                      type="text"
                      maxLength={120}
                      value={form.title}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, title: e.target.value }))
                      }
                      placeholder="Ví dụ: Kèo đôi nam nữ tối thứ 6 phong trào vui vẻ..."
                      className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 sm:text-sm"
                    />

                    {/* Compact Title Suggestions */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      <span className="text-[10px] text-slate-400 dark:text-slate-500">Gợi ý:</span>
                      {TITLE_SUGGESTIONS.map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, title: sug }))
                          }
                          className="rounded-sm border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 px-2 py-0.5 text-[10.5px] text-slate-600 dark:text-slate-400 transition hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/70 hover:text-emerald-700 dark:hover:text-emerald-400"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Venue Search & Autocomplete */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Sân cầu lông <span className="text-rose-500">*</span>
                    </label>

                    {selectedVenue && form.venueName === selectedVenue.name ? (
                      <div className="mt-1 flex items-center justify-between rounded-sm border border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/70 dark:bg-emerald-950/60 p-2.5 shadow-2xs sm:p-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-sm bg-emerald-600 text-white">
                            <MapPin className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                                {selectedVenue.name}
                              </span>
                              <span className="rounded bg-emerald-200/80 dark:bg-emerald-900/70 px-1.5 py-0.2 text-[10px] font-semibold text-emerald-900 dark:text-emerald-300">
                                Đã chọn
                              </span>
                            </div>
                            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {[selectedVenue.district, selectedVenue.city]
                                .filter(Boolean)
                                .join(" · ")}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedVenue(null)}
                          className="flex-shrink-0 rounded-sm border border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 transition hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                        >
                          Đổi sân
                        </button>
                      </div>
                    ) : (
                      <div className="mt-1 space-y-1.5">
                        <div className="relative">
                          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
                          <input
                            type="text"
                            value={form.venueName}
                            onChange={(e) => {
                              setForm((prev) => ({
                                ...prev,
                                venueName: e.target.value,
                                venueId: undefined,
                              }));
                            }}
                            placeholder="Gõ tên sân (Kỳ Hòa, Lan Anh, Tân Bình, Quận 10...)"
                            className="w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 pl-9 pr-8 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 sm:text-sm"
                          />
                          {form.venueName && (
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  venueName: "",
                                  venueId: undefined,
                                }))
                              }
                              className="absolute right-2.5 top-2.5 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>

                        {venueSearch.length >= 1 && (
                          <div className="max-h-52 overflow-y-auto rounded-sm border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-slate-900 p-1.5 shadow-sm">
                            <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                              Gợi ý sân phù hợp ({venueSuggestions.length})
                            </div>
                            {venuesQuery.isLoading ? (
                              <div className="p-2 text-center text-xs text-slate-500 dark:text-slate-400">
                                Đang tìm kiếm sân...
                              </div>
                            ) : venueSuggestions.length > 0 ? (
                              <div className="grid gap-1">
                                {venueSuggestions.map((venue) => {
                                  const vId =
                                    venue.id ?? venue._id ?? venue.name;
                                  return (
                                    <button
                                      key={vId}
                                      type="button"
                                      onClick={() => selectVenueSuggestion(venue)}
                                      className="flex items-center justify-between rounded-sm p-2 text-left transition hover:bg-emerald-50 dark:hover:bg-emerald-950/70"
                                    >
                                      <div className="min-w-0 pr-2">
                                        <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                                          {venue.name}
                                        </div>
                                        <div className="truncate text-[11px] text-emerald-700 dark:text-emerald-400">
                                          {[venue.district, venue.city]
                                            .filter(Boolean)
                                            .join(" · ")}
                                        </div>
                                        <div className="truncate text-[10px] text-slate-400 dark:text-slate-500">
                                          {venue.address}
                                        </div>
                                      </div>
                                      <span className="flex-shrink-0 rounded-sm bg-emerald-100 dark:bg-emerald-950/75 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-300">
                                        Chọn
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="p-2 text-[11px] text-slate-500 dark:text-slate-400">
                                Không có trong danh mục. Bạn vẫn có thể dùng tên này và nhập Quận bên dưới.
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* District & City (Inline 2-cols) */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Quận / Huyện <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        list="session-create-districts"
                        value={form.district}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            district: e.target.value,
                          }))
                        }
                        placeholder="Ví dụ: Quận 10, Tân Bình, Cầu Giấy..."
                        className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 sm:text-sm"
                      />
                      <datalist id="session-create-districts">
                        {getDistricts(form.city).map((d) => (
                          <option key={d} value={d} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Thành phố / Tỉnh <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        list="session-create-cities"
                        value={form.city}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, city: e.target.value }))
                        }
                        placeholder="Hồ Chí Minh, Hà Nội, Đà Nẵng..."
                        className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 sm:text-sm"
                      />
                      <datalist id="session-create-cities">
                        {VIETNAM_PROVINCES.map((p) => (
                          <option key={p.name} value={p.name} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  {/* Interactive Map Preview & Pin Picker for Venue Location */}
                  {(() => {
                    const [defaultLat, defaultLng] = resolveLocationCoords(
                      form.district,
                      form.city,
                      form.venueName,
                    );
                    const currentLat =
                      typeof form.latitude === "number" &&
                      !Number.isNaN(form.latitude)
                        ? form.latitude
                        : defaultLat;
                    const currentLng =
                      typeof form.longitude === "number" &&
                      !Number.isNaN(form.longitude)
                        ? form.longitude
                        : defaultLng;

                    return (
                      <div className="rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-slate-50/60 dark:bg-slate-800/60 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                              Định vị sân trên bản đồ
                            </span>
                            {form.latitude && form.longitude ? (
                              <span className="rounded-sm bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 tabular-nums">
                                Đã ghim tọa độ ({form.latitude.toFixed(4)},{" "}
                                {form.longitude.toFixed(4)})
                              </span>
                            ) : (
                              <span className="rounded-sm bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400">
                                Tự động theo khu vực
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {form.latitude && form.longitude && (
                              <button
                                type="button"
                                onClick={() =>
                                  setForm((prev) => ({
                                    ...prev,
                                    latitude: undefined,
                                    longitude: undefined,
                                  }))
                                }
                                className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600"
                              >
                                Đặt lại tọa độ
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setShowMapPicker((prev) => !prev)}
                              className="rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/70 transition"
                            >
                              {showMapPicker ? "Thu gọn bản đồ" : "Mở bản đồ ghim sân"}
                            </button>
                          </div>
                        </div>

                        {showMapPicker && (
                          <div className="mt-2.5 space-y-2">
                            <MapWrapper
                              venues={[]}
                              center={[currentLat, currentLng]}
                              zoom={14}
                              pickerMode={true}
                              pickedCoords={[currentLat, currentLng]}
                              onPickLocation={(lat, lng) => {
                                setForm((prev) => ({
                                  ...prev,
                                  latitude: lat,
                                  longitude: lng,
                                }));
                                toast.info(
                                  "Đã cập nhật vị trí ghim sân!",
                                  `Tọa độ: ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
                                );
                              }}
                              showPreviewCard={false}
                              showFitBoundsBtn={false}
                              className="h-[220px] w-full rounded-sm"
                            />
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>
                                Chạm vào bản đồ hoặc kéo ghim đỏ{" "}
                                <strong>Vị trí sân</strong> tới đúng cổng sân.
                              </span>
                              <input
                                type="url"
                                value={form.googleMapsUrl || ""}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    googleMapsUrl: e.target.value,
                                  }))
                                }
                                placeholder="Link Google Maps chỉ đường (không bắt buộc)..."
                                className="sm:w-64 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* DateTime & Duration & Court / Shuttlecock */}
                  <div className="grid gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-7">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Ngày & Giờ bắt đầu <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="datetime-local"
                        value={form.datetime}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            datetime: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none transition focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 sm:text-sm"
                      />

                      {/* Quick Time Helper Chips */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500">Chọn nhanh:</span>
                        {[
                          { key: "tonight_18", label: "Tối nay 18:00" },
                          { key: "tonight_1930", label: "Tối nay 19:30" },
                          { key: "tomorrow_1930", label: "Tối mai 19:30" },
                          { key: "sun_08", label: "Sáng CN 08:00" },
                        ].map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                datetime: getPresetDateTime(item.key as any),
                              }))
                            }
                            className="rounded-sm border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 px-2 py-0.5 text-[10.5px] text-slate-600 dark:text-slate-400 transition hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/70 hover:text-emerald-700 dark:hover:text-emerald-400"
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Thời lượng chơi
                      </label>
                      <div className="mt-1 grid grid-cols-2 gap-1.5">
                        {DURATION_OPTIONS.map((opt) => {
                          const selected = form.duration === opt.minutes;
                          return (
                            <button
                              key={opt.minutes}
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  duration: opt.minutes,
                                }))
                              }
                              className={`rounded-sm border py-2 text-xs font-semibold transition tabular-nums ${
                                selected
                                  ? "border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950"
                                  : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-500"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Court Number & Shuttlecock */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Số sân (không bắt buộc)
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={form.courtNumber}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            courtNumber: e.target.value,
                          }))
                        }
                        placeholder="Ví dụ: 3, 4 hoặc Sân 5 khu B"
                        className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 sm:text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Loại cầu sử dụng (không bắt buộc)
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={form.shuttlecock}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            shuttlecock: e.target.value,
                          }))
                        }
                        placeholder="Ví dụ: Thành Công, Hải Yến, Yonex..."
                        className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 sm:text-sm"
                      />
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {SHUTTLECOCK_PRESETS.map((brand) => (
                          <button
                            key={brand}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                shuttlecock: brand,
                              }))
                            }
                            className={`rounded-sm border px-2 py-0.5 text-[10.5px] font-medium transition ${
                              form.shuttlecock === brand
                                ? "border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950"
                                : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-white dark:hover:bg-slate-800"
                            }`}
                          >
                            {brand}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* CARD 2: NGƯỜI CHƠI, TRÌNH ĐỘ & CHI PHÍ */}
              <section className="rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-4 shadow-xs sm:rounded-sm sm:p-5">
                <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-sm bg-emerald-100 dark:bg-emerald-950/75 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    2
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                      Quy mô, Trình độ & Chi phí
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                      Số người, giới hạn kỹ năng và chính sách cọc VietQR
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 space-y-4 sm:mt-4 sm:space-y-4.5">
                  {/* Max Players Stepper: Compact Inline Row */}
                  <div className="flex items-center justify-between gap-3 rounded-sm bg-slate-50/70 dark:bg-slate-800/70 p-2.5 sm:p-3 border border-slate-200/70 dark:border-slate-800">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                        Số người tối đa
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                        Bao gồm cả bạn (Host)
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            maxPlayers: Math.max(2, prev.maxPlayers - 1),
                          }))
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 transition hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/70 active:scale-95"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <div className="flex h-8 min-w-[70px] items-center justify-center rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                        <Users className="mr-1 h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        {form.maxPlayers} người
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            maxPlayers: Math.min(32, prev.maxPlayers + 1),
                          }))
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 transition hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/70 active:scale-95"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* DualSkillRangeSlider */}
                  <div>
                    <DualSkillRangeSlider
                      selectedSkills={form.skillRequirements}
                      onChange={(skills) =>
                        setForm((prev) => ({
                          ...prev,
                          skillRequirements: skills,
                        }))
                      }
                    />
                  </div>

                  {/* Price Split vs Fixed Price */}
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Hình thức chi phí sân
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            priceSplit: true,
                            price: 0,
                          }))
                        }
                        className={`rounded-sm border p-2.5 text-left transition ${form.priceSplit
                          ? "border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/65 ring-1 ring-emerald-300 font-semibold"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            Chia đều tại sân
                          </span>
                          {form.priceSplit && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          )}
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400 leading-tight">
                          Tiền sân & cầu chia đều sau trận
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            priceSplit: false,
                            price: prev.price > 0 ? prev.price : 70000,
                          }))
                        }
                        className={`rounded-sm border p-2.5 text-left transition ${!form.priceSplit
                          ? "border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/65 ring-1 ring-emerald-300 font-semibold"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            Cố định / người
                          </span>
                          {!form.priceSplit && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          )}
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400 leading-tight">
                          Thu phí trọn gói mỗi thành viên
                        </p>
                      </button>
                    </div>

                    {/* Fixed Price Settings */}
                    {!form.priceSplit && (
                      <div className="mt-2 space-y-2.5 rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 p-3">
                        {/* Toggle Gender Pricing */}
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800">
                          <div>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                              Chế độ tiền Nam / Nữ khác nhau
                            </span>
                            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                              Áp dụng mức phí riêng cho Nam và Nữ (Ưu đãi nữ chơi cầu)
                            </p>
                          </div>
                          <label className="relative inline-flex cursor-pointer items-center shrink-0">
                            <input
                              type="checkbox"
                              checked={form.hasGenderPricing}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  hasGenderPricing: e.target.checked,
                                }))
                              }
                              className="peer sr-only"
                            />
                            <div className="h-5 w-9 rounded-full bg-slate-200 dark:bg-slate-700 transition after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:bg-emerald-600 peer-checked:after:translate-x-full peer-focus:outline-none" />
                          </label>
                        </div>

                        {form.hasGenderPricing ? (
                          /* Two-column pricing: Nam & Nữ */
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            {/* Tiền Nam */}
                            <div className="rounded-sm border border-blue-200 dark:border-blue-800/70 bg-white dark:bg-slate-900 p-2.5">
                              <div className="flex items-center justify-between text-xs font-bold text-blue-900 dark:text-blue-300 mb-1">
                                <span className="flex items-center gap-1">
                                  Tiền Nam
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  step={5000}
                                  min={0}
                                  value={form.price}
                                  onChange={(e) =>
                                    setForm((prev) => ({
                                      ...prev,
                                      price: Number(e.target.value),
                                    }))
                                  }
                                  className="w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100 outline-none focus:border-blue-400 focus:bg-white dark:focus:bg-slate-800"
                                />
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">đ</span>
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {[60000, 70000, 80000, 100000].map((amt) => (
                                  <button
                                    key={amt}
                                    type="button"
                                    onClick={() => setForm((prev) => ({ ...prev, price: amt }))}
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                                      form.price === amt
                                        ? "bg-blue-100 dark:bg-blue-950/75 text-blue-800 dark:text-blue-300 font-bold border border-blue-300 dark:border-blue-700/80"
                                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                                    }`}
                                  >
                                    {amt / 1000}k
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Tiền Nữ */}
                            <div className="rounded-sm border border-rose-200 dark:border-rose-800/70 bg-white dark:bg-slate-900 p-2.5">
                              <div className="flex items-center justify-between text-xs font-bold text-rose-900 dark:text-rose-200 mb-1">
                                <span className="flex items-center gap-1">
                                  Tiền Nữ
                                </span>
                                {form.priceFemale === 0 && (
                                  <span className="text-[10px] bg-rose-100 dark:bg-rose-950/75 text-rose-700 dark:text-rose-300 px-1.5 rounded-sm font-bold">
                                    Free Nữ
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  step={5000}
                                  min={0}
                                  value={form.priceFemale}
                                  onChange={(e) =>
                                    setForm((prev) => ({
                                      ...prev,
                                      priceFemale: Number(e.target.value),
                                    }))
                                  }
                                  className="w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100 outline-none focus:border-rose-400 focus:bg-white dark:focus:bg-slate-800"
                                />
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">đ</span>
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {[0, 40000, 50000, 60000].map((amt) => (
                                  <button
                                    key={amt}
                                    type="button"
                                    onClick={() => setForm((prev) => ({ ...prev, priceFemale: amt }))}
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                                      form.priceFemale === amt
                                        ? "bg-rose-100 dark:bg-rose-950/75 text-rose-800 dark:text-rose-300 font-bold border border-rose-300 dark:border-rose-700/80"
                                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                                    }`}
                                  >
                                    {amt === 0 ? "0đ (Free)" : `${amt / 1000}k`}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : (
                          /* Standard Single Price */
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                step={10000}
                                min={0}
                                value={form.price}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    price: Number(e.target.value),
                                  }))
                                }
                                className="w-28 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-400 sm:text-sm"
                              />
                              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                đ / người
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1">
                              {[50000, 70000, 80000, 100000].map((amt) => (
                                <button
                                  key={amt}
                                  type="button"
                                  onClick={() =>
                                    setForm((prev) => ({ ...prev, price: amt }))
                                  }
                                  className={`rounded-sm border px-2 py-0.5 text-[10.5px] font-medium transition ${
                                    form.price === amt
                                      ? "border-emerald-400 bg-emerald-100 dark:bg-emerald-950/75 text-emerald-800 dark:text-emerald-300 font-bold"
                                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                                  }`}
                                >
                                  {amt / 1000}k
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* VietQR P2P Direct Deposit Settings */}
                  <div className="rounded-sm border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/50 p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                            Yêu cầu chuyển cọc trực tiếp cho Host (VietQR P2P)
                          </div>
                          <div className="text-[10.5px] text-slate-600 dark:text-slate-400 leading-tight">
                            Hệ thống tạo mã VietQR trỏ thẳng vào STK ngân hàng của bạn. Bạn tự kiểm tra & duyệt slot.
                          </div>
                        </div>
                      </div>

                      {/* iOS Toggle Switch */}
                      <label className="relative inline-flex cursor-pointer items-center flex-shrink-0">
                        <input
                          type="checkbox"
                          checked={form.depositRequired}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              depositRequired: e.target.checked,
                            }))
                          }
                          className="peer sr-only"
                        />
                        <div className="h-5 w-9 rounded-full bg-slate-200 dark:bg-slate-700 transition after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:bg-emerald-600 peer-checked:after:translate-x-full peer-focus:outline-none" />
                      </label>
                    </div>

                    {form.depositRequired && (
                      <div className="mt-3 space-y-3 border-t border-emerald-200/80 dark:border-emerald-800/70 pt-3">
                        {/* Host P2P Bank Info */}
                        <div className="rounded-sm border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-slate-900 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300">
                              Tài khoản ngân hàng của bạn (Nhận cọc trực tiếp)
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                              Nền tảng không giữ tiền hộ
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <select
                              value={hostBank.bankId}
                              onChange={(e) => {
                                const bankOptions: Record<string, string> = {
                                  MB: "MBBank (Ngân hàng Quân Đội)",
                                  VCB: "Vietcombank",
                                  TCB: "Techcombank",
                                  CTG: "VietinBank",
                                  BIDV: "BIDV",
                                  VPB: "VPBank",
                                  ACB: "ACB",
                                  TPB: "TPBank",
                                  VBA: "Agribank",
                                  OCB: "OCB",
                                  SHB: "SHB",
                                  HDB: "HDBank",
                                  STB: "Sacombank",
                                  VIB: "VIB",
                                  MSB: "MSB (Ngân hàng Hàng Hải)",
                                };
                                setHostBank((p) => ({
                                  ...p,
                                  bankId: e.target.value,
                                  bankName: bankOptions[e.target.value] || e.target.value,
                                }));
                              }}
                              className="rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
                            >
                              <option value="MB">MBBank</option>
                              <option value="VCB">Vietcombank</option>
                              <option value="TCB">Techcombank</option>
                              <option value="CTG">VietinBank</option>
                              <option value="BIDV">BIDV</option>
                              <option value="VPB">VPBank</option>
                              <option value="ACB">ACB</option>
                              <option value="TPB">TPBank</option>
                              <option value="VBA">Agribank</option>
                              <option value="OCB">OCB</option>
                              <option value="SHB">SHB</option>
                              <option value="HDB">HDBank</option>
                              <option value="STB">Sacombank</option>
                              <option value="VIB">VIB</option>
                              <option value="MSB">MSB</option>
                            </select>
                            <input
                              type="text"
                              value={hostBank.accountNumber}
                              onChange={(e) =>
                                setHostBank((p) => ({
                                  ...p,
                                  accountNumber: e.target.value,
                                }))
                              }
                              placeholder="Số tài khoản của bạn"
                              className="rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
                            />
                            <input
                              type="text"
                              value={hostBank.accountHolder}
                              onChange={(e) =>
                                setHostBank((p) => ({
                                  ...p,
                                  accountHolder: e.target.value.toUpperCase(),
                                }))
                              }
                              placeholder="TÊN CHỦ TK (KHÔNG DẤU)"
                              className="rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5 text-xs font-bold uppercase text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>

                        {/* Deposit Amount */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                            Tiền cọc mỗi người:
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="number"
                              step={10000}
                              min={10000}
                              value={form.depositAmount}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  depositAmount: Number(e.target.value),
                                }))
                              }
                              className="w-24 rounded-sm border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-bold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
                            />
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mr-1">
                              đ
                            </span>
                            {[30000, 50000, 70000, 100000].map((amt) => (
                              <button
                                key={amt}
                                type="button"
                                onClick={() =>
                                  setForm((prev) => ({
                                    ...prev,
                                    depositAmount: amt,
                                  }))
                                }
                                className={`rounded-sm border px-2 py-0.5 text-[10.5px] font-semibold transition ${form.depositAmount === amt
                                  ? "border-emerald-500 bg-emerald-600 text-white"
                                  : "border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                                  }`}
                              >
                                {amt === 50000 ? "50k (gợi ý)" : `${amt / 1000}k`}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Cancellation Policy (Segmented 3-button row) */}
                        <div>
                          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                            Hủy hoàn cọc 100%:
                          </span>
                          <div className="grid grid-cols-3 gap-1.5">
                            {CANCEL_POLICIES.map((pol) => {
                              const isSelected =
                                form.cancelPolicyHours === pol.hours;
                              return (
                                <button
                                  key={pol.hours}
                                  type="button"
                                  onClick={() =>
                                    setForm((prev) => ({
                                      ...prev,
                                      cancelPolicyHours: pol.hours,
                                    }))
                                  }
                                  className={`rounded-sm border p-2 text-center transition ${isSelected
                                    ? "border-emerald-500 bg-white dark:bg-slate-900 shadow-2xs ring-1 ring-emerald-300 font-bold"
                                    : "border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/45 hover:bg-white dark:hover:bg-slate-800"
                                    }`}
                                >
                                  <div className="text-xs text-slate-900 dark:text-slate-100">
                                    {pol.label}
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                                    {pol.desc}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* CARD 3: TÙY CHỌN (GHI CHÚ & ẢNH BÌA) - COLLAPSIBLE ACCORDION */}
              <section className="rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 shadow-xs sm:rounded-sm overflow-hidden transition">
                <button
                  type="button"
                  onClick={() => setIsOptionsOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between p-4 text-left hover:bg-slate-50/50 dark:hover:bg-slate-800/60 sm:p-5"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-sm bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                      <FileText className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                          Liên hệ, Ghi chú & Ảnh bìa tùy chọn
                        </span>
                        <span className="rounded-sm bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                          Không bắt buộc
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {form.notes || form.coverImage || form.contactPhone
                          ? "Đã tùy chỉnh liên hệ / ghi chú / ảnh bìa"
                          : "SĐT/Zalo riêng cho thành viên, dặn dò và ảnh sân..."}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-slate-400 dark:text-slate-500">
                    {isOptionsOpen ? (
                      <ChevronUp className="h-5 w-5" />
                    ) : (
                      <ChevronDown className="h-5 w-5" />
                    )}
                  </div>
                </button>

                {isOptionsOpen && (
                  <div className="border-t border-slate-100 dark:border-slate-800 p-4 pt-3.5 sm:p-5 sm:pt-4 space-y-4">
                    {/* Optional Host Contact Phone / Zalo (Visible only to joined participants) */}
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                          SĐT / Zalo liên hệ chủ sân (Tùy chọn)
                        </label>
                        {currentUser?.phone &&
                          form.contactPhone !== currentUser.phone && (
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  contactPhone: currentUser.phone || "",
                                }))
                              }
                              className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              Điền từ hồ sơ ({currentUser.phone})
                            </button>
                          )}
                      </div>
                      <input
                        type="tel"
                        maxLength={30}
                        value={form.contactPhone}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            contactPhone: e.target.value,
                          }))
                        }
                        placeholder="VD: 0901 234 567 (chỉ hiện với người đã đăng ký tham gia kèo)"
                        className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 sm:text-sm"
                      />
                      <p className="mt-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                        Bảo mật: Người lạ chưa đăng ký sẽ không nhìn thấy số điện thoại này.
                      </p>
                    </div>

                    {/* Notes Textarea */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                        Ghi chú & Nội quy buổi chơi
                      </label>
                      <textarea
                        rows={3}
                        maxLength={1000}
                        value={form.notes}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, notes: e.target.value }))
                        }
                        placeholder="Ví dụ: Đánh sân số 3. Đã chuẩn bị sẵn nước khoáng và cầu. Anh em đến sớm 10 phút nhé..."
                        className="mt-1 w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 p-2.5 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/50 sm:text-sm"
                      />

                      {/* Quick Note Tags */}
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {NOTE_TAGS.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => {
                              setForm((prev) => {
                                const current = prev.notes.trim();
                                const updated = current
                                  ? `${current}\n- ${tag.replace(/^[^a-zA-Z0-9À-ỹ]+/i, "")}`
                                  : `- ${tag.replace(/^[^a-zA-Z0-9À-ỹ]+/i, "")}`;
                                return { ...prev, notes: updated };
                              });
                            }}
                            className="rounded-sm border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 px-2 py-0.5 text-[10.5px] text-slate-600 dark:text-slate-400 transition hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/70 hover:text-emerald-700 dark:hover:text-emerald-400"
                          >
                            + {tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Cover Image Upload & Default Image Preview */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                          Ảnh bìa buổi đánh
                        </label>
                        {form.coverImage &&
                        form.coverImage !== DEFAULT_BADMINTON_COVER ? (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({ ...prev, coverImage: "" }))
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Xóa · Dùng ảnh mặc định</span>
                          </button>
                        ) : (
                          <span className="text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400">
                            Mặc định dùng ảnh chuẩn CLVL nếu không tải lên
                          </span>
                        )}
                      </div>

                      <input
                        id="session-cover-file-input"
                        ref={coverFileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/*"
                        onChange={handleCoverFileChange}
                        className="sr-only"
                      />

                      {coverUploadError && (
                        <div className="mb-2 flex items-center gap-2 rounded-sm border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/55 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                          <span>{coverUploadError}</span>
                        </div>
                      )}

                      <div className="grid gap-3 sm:grid-cols-12 items-center rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-slate-50/60 dark:bg-slate-800/60 p-3">
                        {/* Image Preview Box - Clickable Label on Mobile & Desktop */}
                        <label
                          htmlFor="session-cover-file-input"
                          className="group relative sm:col-span-5 h-36 sm:h-32 cursor-pointer overflow-hidden rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-900 block"
                        >
                          <img
                            src={resolveCoverImage(form.coverImage)}
                            alt="Ảnh bìa buổi chơi"
                            onError={(e) => {
                              e.currentTarget.src = DEFAULT_BADMINTON_COVER;
                            }}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25 pointer-events-none" />
                          <div className="absolute top-2 left-2 pointer-events-none">
                            <span
                              className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-bold text-white shadow-xs ${
                                form.coverImage &&
                                form.coverImage !== DEFAULT_BADMINTON_COVER
                                  ? "bg-emerald-600/95"
                                  : "bg-slate-900/80 border border-white/20"
                              }`}
                            >
                              {form.coverImage &&
                              form.coverImage !== DEFAULT_BADMINTON_COVER
                                ? "Ảnh đã tải lên"
                                : "Ảnh mặc định"}
                            </span>
                          </div>
                          <div className="absolute bottom-2 inset-x-2 flex items-center justify-center gap-1 rounded-sm bg-black/65 backdrop-blur-xs py-1 text-[10.5px] font-bold text-white border border-white/20 pointer-events-none">
                            <Camera className="h-3 w-3 text-emerald-400" />
                            <span>Chạm vào đây để đổi ảnh</span>
                          </div>
                        </label>

                        {/* Upload Controls */}
                        <div className="sm:col-span-7 flex flex-col justify-center space-y-2">
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            Bạn có thể tải ảnh chụp sân cầu lông hoặc đội nhóm của mình lên. Nếu không tải ảnh, hệ thống sẽ tự động sử dụng <strong>ảnh mặc định</strong> bên cạnh.
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <label
                              htmlFor="session-cover-file-input"
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 active:scale-95 ${
                                isUploadingCover
                                  ? "pointer-events-none opacity-60"
                                  : ""
                              }`}
                            >
                              {isUploadingCover ? (
                                <>
                                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                  <span>Đang xử lý ảnh...</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="h-3.5 w-3.5" />
                                  <span>
                                    {form.coverImage &&
                                    form.coverImage !== DEFAULT_BADMINTON_COVER
                                      ? "Đổi hình ảnh khác"
                                      : "Tải hình lên từ điện thoại / máy tính"}
                                  </span>
                                </>
                              )}
                            </label>

                            {form.coverImage &&
                              form.coverImage !== DEFAULT_BADMINTON_COVER && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm((prev) => ({
                                      ...prev,
                                      coverImage: "",
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-700"
                                >
                                  <span>Dùng lại ảnh mặc định</span>
                                </button>
                              )}
                          </div>
                          <span className="text-[10.5px] text-slate-400 dark:text-slate-500">
                            Hỗ trợ ảnh chụp từ Camera điện thoại, Thư viện ảnh (JPG, PNG, WebP, HEIC)
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* ACTION BUTTON BAR: Compact & Clean */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-sm sm:rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-3.5 sm:p-4 shadow-xs">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  <span>Hỗ trợ mã VietQR trực tiếp Host · Tự động cấp mã Check-in</span>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href="/"
                    className="flex-1 sm:flex-initial text-center rounded-sm border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400 transition hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Hủy bỏ
                  </Link>
                  <button
                    type="submit"
                    disabled={createMutation.isPending}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-sm bg-emerald-600 px-6 py-2 text-xs sm:text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {createMutation.isPending ? (
                      <>
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        <span>{isEditing ? "Đang lưu..." : "Đang tạo..."}</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {isEditing ? "Lưu thay đổi" : "Tạo buổi chơi ngay"}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Desktop Live Preview & Tips Rail (4 to 5 cols) */}
          <div className="hidden lg:col-span-5 lg:block xl:col-span-4">
            <div className="sticky top-20 space-y-4">
              {/* Preview Card */}
              <div className="rounded-sm border border-slate-200/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-sm bg-emerald-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Xem trước thẻ kèo
                    </h3>
                  </div>
                  <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                    Live Preview
                  </span>
                </div>

                <div className="mt-3">
                  <MatchCard session={previewSession as any} />
                </div>
              </div>

              {/* Tips Card */}
              <div className="rounded-sm border border-emerald-200/80 dark:border-emerald-800/70 bg-gradient-to-br from-emerald-50/70 to-white dark:from-emerald-950/50 dark:to-slate-900 p-4 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  Lưu ý khi đăng kèo
                </div>
                <ul className="mt-2.5 space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                    <span>
                      <strong>VietQR P2P trực tiếp:</strong> Giúp người chơi chuyển cọc thẳng tới tài khoản Host, giảm tình trạng bùng kèo.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                    <span>
                      <strong>Trình độ rõ ràng:</strong> Chọn khoảng trình độ phù hợp giúp người xem dễ dàng quyết định tham gia.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                    <span>
                      <strong>Mã Check-in:</strong> Sau khi tạo xong, bạn sẽ nhận được mã 6 số để điểm danh tại sân.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </RequireAuth>
  );
}

export default function CreateSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="p-16 text-center text-slate-500 dark:text-slate-400">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
          <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-400">
            Đang tải biểu mẫu buổi chơi...
          </p>
        </div>
      }
    >
      <CreateSessionForm />
    </Suspense>
  );
}
