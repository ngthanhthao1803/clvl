"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, venuesApi } from "@/lib/api";
import { MatchCard } from "@/components/cards/MatchCard";
import {
  MapWrapper,
  type MapVenueItem,
  type MapBounds,
} from "@/components/map/MapWrapper";
import {
  MapPin,
  SlidersHorizontal,
  Map as MapIcon,
  List,
  LayoutGrid,
  LayoutList,
  Search,
  X,
  Bookmark,
  PlusCircle,
  ShieldCheck,
  Locate,
  CalendarDays,
  Compass,
  Building2,
  Maximize2,
  Minimize2,
  Navigation,
  Star,
  Phone,
} from "lucide-react";
import { useSavedSessionsStore } from "@/stores/saved-sessions-store";
import {
  VIETNAM_PROVINCES,
  getDistricts,
  resolveLocationCoords,
  getDistanceKm,
  formatDistanceKm,
  estimateTravelMinutes,
} from "@/lib/vietnam-locations";
import { SKILL_OPTIONS } from "@/lib/skills";
import { toast } from "@/stores/toast-store";

const fallbackSessions = [
  {
    id: "demo-session-1",
    title: "Buổi đôi tối thứ 6 phong trào",
    venueName: "Sân Cầu Lông Kỳ Hòa",
    courtNumber: 3,
    district: "Quận 10",
    city: "Hồ Chí Minh",
    datetime: "Hôm nay, 19:30",
    currentPlayers: 4,
    maxPlayers: 8,
    skillRequirements: ["TB+"],
    matchType: "doubles",
    price: 80000,
    depositRequired: true,
    latitude: 10.7746,
    longitude: 106.6669,
    coverImage: "/images/covers/badminton.jpg",
    host: {
      name: "Hoàng Toàn",
      reputation: 100,
      isVerifiedHost: true,
    },
  },
  {
    id: "demo-session-2",
    title: "Giao lưu đôi nam nữ cuối tuần",
    venueName: "Sân Cầu Lông Lan Anh",
    courtNumber: 5,
    district: "Quận 10",
    city: "Hồ Chí Minh",
    datetime: "Ngày mai, 08:00",
    currentPlayers: 6,
    maxPlayers: 8,
    skillRequirements: ["Khá"],
    matchType: "mixed doubles",
    price: 90000,
    depositRequired: true,
    latitude: 10.779,
    longitude: 106.671,
    coverImage: "/images/covers/badminton.jpg",
    host: {
      name: "Thanh Thảo",
      reputation: 98,
      isVerifiedHost: true,
    },
  },
  {
    id: "demo-session-3",
    title: "Kèo nhẹ Newbie & Yếu giao lưu",
    venueName: "Sân Cầu Lông Đào Duy Anh",
    courtNumber: 2,
    district: "Phú Nhuận",
    city: "Hồ Chí Minh",
    datetime: "Hôm nay, 20:00",
    currentPlayers: 3,
    maxPlayers: 6,
    skillRequirements: ["Newbie", "Yếu+"],
    matchType: "doubles",
    price: 65000,
    depositRequired: false,
    latitude: 10.7992,
    longitude: 106.6803,
    coverImage: "/images/covers/badminton.jpg",
    host: {
      name: "Minh Trí",
      reputation: 95,
      isVerifiedHost: false,
    },
  },
  {
    id: "demo-session-4",
    title: "Đôi Nam TB-TB+ rèn kỹ thuật đập cầu",
    venueName: "Sân Cầu Lông Viettel",
    courtNumber: 1,
    district: "Tân Bình",
    city: "Hồ Chí Minh",
    datetime: "Ngày mai, 18:30",
    currentPlayers: 7,
    maxPlayers: 8,
    skillRequirements: ["TB", "TB+"],
    matchType: "doubles",
    price: 75000,
    depositRequired: true,
    latitude: 10.8015,
    longitude: 106.6558,
    coverImage: "/images/covers/badminton.jpg",
    host: {
      name: "Quốc Hưng",
      reputation: 100,
      isVerifiedHost: true,
    },
  },
  {
    id: "demo-session-5",
    title: "Giao lưu rèn thể lực & phản xạ sáng sớm",
    venueName: "Sân Cầu Lông Tre Xanh",
    courtNumber: 4,
    district: "Gò Vấp",
    city: "Hồ Chí Minh",
    datetime: "Chủ nhật, 06:30",
    currentPlayers: 4,
    maxPlayers: 6,
    skillRequirements: ["TB"],
    matchType: "mixed doubles",
    price: 70000,
    depositRequired: false,
    latitude: 10.8387,
    longitude: 106.6653,
    coverImage: "/images/covers/badminton.jpg",
    host: {
      name: "Văn Đức",
      reputation: 92,
      isVerifiedHost: false,
    },
  },
  {
    id: "demo-session-6",
    title: "Đôi nam nữ giao lưu buổi tối",
    venueName: "Sân Cầu Lông Bình Thạnh",
    courtNumber: 6,
    district: "Bình Thạnh",
    city: "Hồ Chí Minh",
    datetime: "Hôm nay, 19:00",
    currentPlayers: 5,
    maxPlayers: 8,
    skillRequirements: ["TB", "Khá"],
    matchType: "mixed doubles",
    price: 85000,
    depositRequired: true,
    latitude: 10.8106,
    longitude: 106.7091,
    coverImage: "/images/covers/badminton.jpg",
    host: {
      name: "Phương Linh",
      reputation: 99,
      isVerifiedHost: true,
    },
  },
  {
    id: "demo-session-7",
    title: "Kèo đôi cọ xát nâng trình độ TB+",
    venueName: "Sân Cầu Lông Tân Sơn",
    courtNumber: 2,
    district: "Tân Bình",
    city: "Hồ Chí Minh",
    datetime: "Ngày mai, 19:30",
    currentPlayers: 2,
    maxPlayers: 6,
    skillRequirements: ["TB+"],
    matchType: "doubles",
    price: 80000,
    depositRequired: true,
    latitude: 10.8123,
    longitude: 106.6621,
    coverImage: "/images/covers/badminton.jpg",
    host: {
      name: "Thế Hùng",
      reputation: 96,
      isVerifiedHost: false,
    },
  },
];

const fallbackVenuesDirectory = [
  {
    id: "venue-ky-hoa",
    name: "Sân Cầu Lông Kỳ Hòa",
    address: "238 Đường 3 Tháng 2, Phường 12, Quận 10",
    district: "Quận 10",
    city: "Hồ Chí Minh",
    latitude: 10.7746,
    longitude: 106.6669,
    courtCount: 8,
    rating: 4.8,
    phone: "0903 112 233",
    priceRange: { min: 80000, max: 130000 },
  },
  {
    id: "venue-lan-anh",
    name: "Sân Cầu Lông Lan Anh",
    address: "291 Cách Mạng Tháng 8, Phường 12, Quận 10",
    district: "Quận 10",
    city: "Hồ Chí Minh",
    latitude: 10.779,
    longitude: 106.671,
    courtCount: 6,
    rating: 4.7,
    phone: "0908 224 556",
    priceRange: { min: 90000, max: 140000 },
  },
  {
    id: "venue-viettel",
    name: "Sân Cầu Lông Viettel Hoàng Hoa Thám",
    address: "158/2A Hoàng Hoa Thám, Phường 12, Tân Bình",
    district: "Tân Bình",
    city: "Hồ Chí Minh",
    latitude: 10.8015,
    longitude: 106.6558,
    courtCount: 10,
    rating: 4.9,
    phone: "0914 335 778",
    priceRange: { min: 75000, max: 120000 },
  },
  {
    id: "venue-dao-duy-anh",
    name: "Sân Cầu Lông Đào Duy Anh",
    address: "21 Đào Duy Anh, Phường 9, Phú Nhuận",
    district: "Phú Nhuận",
    city: "Hồ Chí Minh",
    latitude: 10.7992,
    longitude: 106.6803,
    courtCount: 5,
    rating: 4.6,
    phone: "0909 887 112",
    priceRange: { min: 70000, max: 110000 },
  },
  {
    id: "venue-binh-thanh",
    name: "Sân Cầu Lông Chu Văn An",
    address: "Đường số 1, Phường 26, Bình Thạnh",
    district: "Bình Thạnh",
    city: "Hồ Chí Minh",
    latitude: 10.8106,
    longitude: 106.7091,
    courtCount: 6,
    rating: 4.7,
    phone: "0937 441 990",
    priceRange: { min: 75000, max: 125000 },
  },
  {
    id: "venue-tre-xanh",
    name: "Sân Cầu Lông Tre Xanh",
    address: "50 Xô Viết Nghệ Tĩnh, Gò Vấp",
    district: "Gò Vấp",
    city: "Hồ Chí Minh",
    latitude: 10.8387,
    longitude: 106.6653,
    courtCount: 8,
    rating: 4.6,
    phone: "0988 552 331",
    priceRange: { min: 65000, max: 100000 },
  },
  {
    id: "venue-ly-phong",
    name: "Sân Cầu Lông Lý Phong",
    address: "100 Hùng Vương, Phường 9, Quận 5",
    district: "Quận 5",
    city: "Hồ Chí Minh",
    latitude: 10.7579,
    longitude: 106.6708,
    courtCount: 6,
    rating: 4.8,
    phone: "0902 778 991",
    priceRange: { min: 80000, max: 130000 },
  },
  {
    id: "venue-quan-7",
    name: "Sân Cầu Lông T793 Quận 7",
    address: "Hẻm 793 Trần Xuân Soạn, Tân Hưng, Quận 7",
    district: "Quận 7",
    city: "Hồ Chí Minh",
    latitude: 10.7422,
    longitude: 106.7058,
    courtCount: 8,
    rating: 4.7,
    phone: "0906 119 882",
    priceRange: { min: 80000, max: 130000 },
  },
];

function HomePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchKeyword, setSearchKeyword] = useState("");
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [activeChip, setActiveChip] = useState<string>("all");
  const [selectedDateKey, setSelectedDateKey] = useState<string>("");
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  // Map-specific states
  const [mapMode, setMapMode] = useState<"sessions" | "venues">("sessions");
  const [desktopMapExpanded, setDesktopMapExpanded] = useState(false);
  const [filterByMapBounds, setFilterByMapBounds] = useState(false);
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [radiusKm, setRadiusKm] = useState<number | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);

  const [mounted, setMounted] = useState(false);
  const savedIds = useSavedSessionsStore((s) => s.savedIds);
  const getSavedList = useSavedSessionsStore((s) => s.getSavedList);
  const savedCount = mounted ? savedIds.length : 0;

  useEffect(() => {
    setMounted(true);
  }, []);

  // React to URL query parameters (e.g., clicking "Bản Đồ Sân" /?tab=map or "Đã lưu" /?chip=saved in Navbar)
  useEffect(() => {
    if (!searchParams) return;
    const chip = searchParams.get("chip") || searchParams.get("filter");
    if (chip === "saved") {
      setActiveChip("saved");
    }
    const tab = searchParams.get("tab");
    if (tab === "map") {
      setMobileView("map");
      setDesktopMapExpanded(true);
    } else if (tab === "list") {
      setMobileView("list");
      setDesktopMapExpanded(false);
    }
    const search = searchParams.get("search");
    if (search !== null) {
      setSearchKeyword(search);
    }
  }, [searchParams]);

  const [uiFilters, setUiFilters] = useState({
    city: "",
    district: "",
    skillLevel: "",
    matchType: "",
    status: "open",
    datetimeFrom: "",
    datetimeTo: "",
    depositOnly: false,
  });

  const [appliedFilters, setAppliedFilters] = useState(() => ({
    city: "",
    district: "",
    skillLevel: "",
    matchType: "",
    status: "open",
  }));

  const sessionsQuery = useQuery({
    queryKey: ["home-sessions", appliedFilters],
    queryFn: async () => {
      const params = Object.fromEntries(
        Object.entries(appliedFilters).filter(([, value]) => value),
      );
      try {
        const response = await api.get("/sessions", { params });
        const sessions = response.data?.data?.sessions;
        if (Array.isArray(sessions)) {
          return sessions;
        }
      } catch (err) {
        console.warn("Using fallback sessions:", err);
      }
      return fallbackSessions;
    },
  });

  // Fetch Venues Directory when user switches Map to "Sân cầu lông" mode
  const venuesDirectoryQuery = useQuery({
    queryKey: [
      "map-venues-directory",
      appliedFilters.city,
      appliedFilters.district,
      searchKeyword,
    ],
    queryFn: async () => {
      try {
        const res = await venuesApi.listVenues({
          city: appliedFilters.city || undefined,
          district: appliedFilters.district || undefined,
          q: searchKeyword.trim() || undefined,
          limit: 100,
        });
        const list = res.data?.data?.venues;
        if (Array.isArray(list) && list.length > 0) {
          return list;
        }
      } catch {}
      return fallbackVenuesDirectory;
    },
    enabled: mapMode === "venues",
    staleTime: 30_000,
  });

  const handleNearMeClick = () => {
    if (activeChip === "nearby") {
      setActiveChip("all");
      setRadiusKm(null);
      return;
    }
    if (userCoords) {
      setActiveChip("nearby");
      if (!radiusKm) setRadiusKm(10);
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Trình duyệt của bạn không hỗ trợ định vị GPS");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        const coords: [number, number] = [
          pos.coords.latitude,
          pos.coords.longitude,
        ];
        setUserCoords(coords);
        setActiveChip("nearby");
        setRadiusKm(10);
        toast.success(
          "Đã bật lọc kèo gần bạn!",
          "Danh sách kèo và bản đồ đã được sắp xếp theo khoảng cách GPS.",
        );
      },
      () => {
        setLocatingGps(false);
        toast.info(
          "Không thể lấy vị trí GPS",
          "Vui lòng cấp quyền vị trí hoặc chọn Quận/Huyện trong bộ lọc.",
        );
      },
      { enableHighAccuracy: true, timeout: 7000 },
    );
  };

  // Resolve coordinates for any session consistently
  const getSessionCoords = (s: any): [number, number] => {
    const lat = Number(s.latitude || s.venue?.latitude);
    const lng = Number(s.longitude || s.venue?.longitude);
    if (!Number.isNaN(lat) && !Number.isNaN(lng) && lat !== 0 && lng !== 0) {
      return [lat, lng];
    }
    return resolveLocationCoords(
      s.district || s.venue?.district,
      s.city,
      s.venueName || s.title,
    );
  };

  // Client-side filtering logic
  const filteredSessions = useMemo(() => {
    let list = (sessionsQuery.data ?? []) as any[];
    const now = Date.now();

    const isPastSession = (s: any) => {
      const matchStart = new Date(s.datetime).getTime();
      if (Number.isNaN(matchStart)) return false;
      const matchEnd = matchStart + (s.duration || 120) * 60 * 1000;
      return now > matchEnd || s.status === "completed";
    };

    const isTodaySession = (s: any) => {
      const d = new Date(s.datetime);
      if (Number.isNaN(d.getTime())) return false;
      const nowDate = new Date();
      return (
        d.getDate() === nowDate.getDate() &&
        d.getMonth() === nowDate.getMonth() &&
        d.getFullYear() === nowDate.getFullYear()
      );
    };

    const isTomorrowSession = (s: any) => {
      const d = new Date(s.datetime);
      if (Number.isNaN(d.getTime())) return false;
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      return (
        d.getDate() === tomorrow.getDate() &&
        d.getMonth() === tomorrow.getMonth() &&
        d.getFullYear() === tomorrow.getFullYear()
      );
    };

    const toLocalDateKey = (dateObj: Date) => {
      const y = dateObj.getFullYear();
      const m = String(dateObj.getMonth() + 1).padStart(2, "0");
      const d = String(dateObj.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    };

    // Keyword search
    if (searchKeyword.trim()) {
      const q = searchKeyword.toLowerCase().trim();
      list = list.filter(
        (s) =>
          (s.title || "").toLowerCase().includes(q) ||
          (s.venueName || "").toLowerCase().includes(q) ||
          (s.district || "").toLowerCase().includes(q) ||
          (s.host?.name || "").toLowerCase().includes(q) ||
          String(s.courtNumber || "").includes(q),
      );
    }

    // 7-Day Date Strip Filter
    if (selectedDateKey) {
      list = list.filter((s) => {
        const d = new Date(s.datetime);
        if (!Number.isNaN(d.getTime())) {
          return toLocalDateKey(d) === selectedDateKey;
        }
        return false;
      });
    }

    // Quick Chip filters
    if (activeChip === "upcoming") {
      list = list.filter((s) => !isPastSession(s));
    } else if (activeChip === "today") {
      list = list.filter((s) => isTodaySession(s));
    } else if (activeChip === "tomorrow") {
      list = list.filter((s) => isTomorrowSession(s));
    } else if (activeChip === "tonight") {
      list = list.filter((s) => {
        const d = new Date(s.datetime);
        if (!Number.isNaN(d.getTime())) {
          return isTodaySession(s) && d.getHours() >= 18;
        }
        const str = String(s.datetime || "").toLowerCase();
        return str.includes("tối");
      });
    } else if (activeChip === "past") {
      list = list.filter((s) => isPastSession(s));
    } else if (activeChip === "escrow") {
      list = list.filter((s) => s.depositRequired || s.price > 0);
    } else if (activeChip === "tb") {
      list = list.filter((s) => {
        const reqs = s.skillRequirements ?? s.skillRequirement ?? [];
        const arr = Array.isArray(reqs) ? reqs : [reqs];
        return arr.some((lvl: string) => String(lvl).includes("TB"));
      });
    } else if (activeChip === "mixed") {
      list = list.filter((s) =>
        String(s.matchType || "")
          .toLowerCase()
          .includes("mixed"),
      );
    } else if (activeChip === "available") {
      list = list.filter((s) => {
        const current = s.currentPlayers ?? s.currentPlayersCount ?? 0;
        const max = s.maxPlayers || 8;
        return max - current > 0 && !isPastSession(s);
      });
    } else if (activeChip === "nearby") {
      list = list.filter((s) => !isPastSession(s));
    } else if (activeChip === "saved") {
      const savedFromList = list.filter((s) =>
        savedIds.includes(String(s.id || s._id)),
      );
      const extraSaved = getSavedList().filter(
        (stored: any) =>
          !savedFromList.some(
            (s) => String(s.id || s._id) === String(stored.id || stored._id),
          ),
      );
      list = [...savedFromList, ...extraSaved];
    }

    // Filter by GPS Radius if active
    if (userCoords && radiusKm && radiusKm > 0) {
      list = list.filter((s) => {
        const [lat, lng] = getSessionCoords(s);
        const dist = getDistanceKm(userCoords[0], userCoords[1], lat, lng);
        return dist <= radiusKm;
      });
    }

    // Filter by Map Viewport Bounds if toggled on
    if (filterByMapBounds && mapBounds) {
      list = list.filter((s) => {
        const [lat, lng] = getSessionCoords(s);
        return (
          lat <= mapBounds.north &&
          lat >= mapBounds.south &&
          lng <= mapBounds.east &&
          lng >= mapBounds.west
        );
      });
    }

    // Smart Sorting: Nếu có tọa độ GPS và chọn "Gần tôi" thì xếp theo khoảng cách, ngược lại xếp kèo sắp diễn ra trước
    return list.slice().sort((a, b) => {
      const pastA = isPastSession(a);
      const pastB = isPastSession(b);
      if (pastA !== pastB) return pastA ? 1 : -1;

      if ((activeChip === "nearby" || radiusKm) && userCoords) {
        const [latA, lngA] = getSessionCoords(a);
        const [latB, lngB] = getSessionCoords(b);
        const distA = getDistanceKm(userCoords[0], userCoords[1], latA, lngA);
        const distB = getDistanceKm(userCoords[0], userCoords[1], latB, lngB);
        return distA - distB;
      }

      const timeA = new Date(a.datetime).getTime() || 0;
      const timeB = new Date(b.datetime).getTime() || 0;
      return timeA - timeB;
    });
  }, [
    sessionsQuery.data,
    searchKeyword,
    activeChip,
    selectedDateKey,
    savedIds,
    getSavedList,
    userCoords,
    radiusKm,
    filterByMapBounds,
    mapBounds,
  ]);

  // Filtered Venues Directory when in "venues" map mode
  const filteredDirectoryVenues = useMemo(() => {
    let list = (venuesDirectoryQuery.data ?? fallbackVenuesDirectory) as any[];
    if (searchKeyword.trim()) {
      const q = searchKeyword.toLowerCase().trim();
      list = list.filter(
        (v) =>
          (v.name || "").toLowerCase().includes(q) ||
          (v.address || "").toLowerCase().includes(q) ||
          (v.district || "").toLowerCase().includes(q),
      );
    }

    return list
      .map((v) => {
        const [lat, lng] =
          v.latitude && v.longitude
            ? [Number(v.latitude), Number(v.longitude)]
            : resolveLocationCoords(v.district, v.city, v.name);
        const distKm = userCoords
          ? getDistanceKm(userCoords[0], userCoords[1], lat, lng)
          : null;
        return {
          ...v,
          resolvedLat: lat,
          resolvedLng: lng,
          distKm,
        };
      })
      .filter((v) => {
        if (userCoords && radiusKm && radiusKm > 0 && v.distKm !== null) {
          if (v.distKm > radiusKm) return false;
        }
        if (filterByMapBounds && mapBounds) {
          return (
            v.resolvedLat <= mapBounds.north &&
            v.resolvedLat >= mapBounds.south &&
            v.resolvedLng <= mapBounds.east &&
            v.resolvedLng >= mapBounds.west
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.distKm !== null && b.distKm !== null) {
          return a.distKm - b.distKm;
        }
        return (b.rating || 0) - (a.rating || 0);
      });
  }, [
    venuesDirectoryQuery.data,
    searchKeyword,
    userCoords,
    radiusKm,
    filterByMapBounds,
    mapBounds,
  ]);

  // 7-Day Date Strip items with live session count per day
  const sevenDaysStrip = useMemo(() => {
    const rawList = (sessionsQuery.data ?? []) as any[];
    const weekdays = [
      "CN",
      "Thứ 2",
      "Thứ 3",
      "Thứ 4",
      "Thứ 5",
      "Thứ 6",
      "Thứ 7",
    ];
    const baseNow = new Date();

    return Array.from({ length: 7 }).map((_, offset) => {
      const target = new Date(
        baseNow.getFullYear(),
        baseNow.getMonth(),
        baseNow.getDate() + offset,
      );
      const y = target.getFullYear();
      const m = String(target.getMonth() + 1).padStart(2, "0");
      const d = String(target.getDate()).padStart(2, "0");
      const key = `${y}-${m}-${d}`;
      const dayMonth = `${d}/${m}`;
      const label =
        offset === 0
          ? "Hôm nay"
          : offset === 1
            ? "Ngày mai"
            : weekdays[target.getDay()];

      const count = rawList.filter((s) => {
        const dt = new Date(s.datetime);
        if (Number.isNaN(dt.getTime())) return false;
        return (
          dt.getFullYear() === y &&
          dt.getMonth() === target.getMonth() &&
          dt.getDate() === target.getDate()
        );
      }).length;

      return {
        key,
        label,
        dayMonth,
        count,
        isWeekend: target.getDay() === 0 || target.getDay() === 6,
      };
    });
  }, [sessionsQuery.data]);

  // Transform sessions or venues into map markers
  const mapVenues = useMemo<MapVenueItem[]>(() => {
    if (mapMode === "venues") {
      return filteredDirectoryVenues.map((v) => {
        const vId = String(v.id ?? v._id ?? v.name);
        return {
          id: vId,
          venueId: vId,
          name: v.name,
          address: v.address || `${v.district || ""}, ${v.city || "TP.HCM"}`,
          district: v.district,
          city: v.city,
          latitude: v.resolvedLat,
          longitude: v.resolvedLng,
          courtCount: v.courtCount || 4,
          rating: v.rating || 4.6,
          phone: v.phone,
          googleMapsUrl: v.googleMapsUrl,
          itemType: "venue",
        };
      });
    }

    return filteredSessions.map((s) => {
      const id = String(s.id ?? s._id ?? s.slug ?? "");
      const [lat, lng] = getSessionCoords(s);
      const current = s.currentPlayers ?? s.currentPlayersCount ?? 0;
      const max = s.maxPlayers || 8;

      return {
        id,
        sessionId: id,
        venueId: s.venue?._id || s.venue?.id,
        name: s.venueName || "Sân Cầu Lông",
        address:
          s.venue?.address ||
          s.address ||
          `${s.district || ""}, ${s.city || "TP. Hồ Chí Minh"}`,
        district: s.district,
        city: s.city,
        latitude: lat,
        longitude: lng,
        price: s.price ?? 0,
        hasGenderPricing: s.hasGenderPricing,
        priceFemale: s.priceFemale,
        sessionTitle: s.title,
        slotsLeft: Math.max(0, max - current),
        maxPlayers: max,
        currentPlayers: current,
        datetime: s.datetime,
        googleMapsUrl: s.googleMapsUrl || s.venue?.googleMapsUrl,
        itemType: "session",
      };
    });
  }, [mapMode, filteredSessions, filteredDirectoryVenues]);

  const updateUiFilter = (key: string, value: any) => {
    setUiFilters((curr) => ({ ...curr, [key]: value }));
  };

  const applyAdvancedFilters = () => {
    setAppliedFilters({
      city: uiFilters.city,
      district: uiFilters.district,
      skillLevel: uiFilters.skillLevel,
      matchType: uiFilters.matchType,
      status: uiFilters.status,
    });
    setShowAdvancedFilters(false);
  };

  const clearAllFilters = () => {
    setSearchKeyword("");
    setActiveChip("all");
    setSelectedDateKey("");
    setRadiusKm(null);
    setFilterByMapBounds(false);
    setUiFilters({
      city: "",
      district: "",
      skillLevel: "",
      matchType: "",
      status: "open",
      datetimeFrom: "",
      datetimeTo: "",
      depositOnly: false,
    });
    setAppliedFilters({
      city: "",
      district: "",
      skillLevel: "",
      matchType: "",
      status: "open",
    });
  };

  return (
    <div suppressHydrationWarning className="space-y-3 pb-20 animate-fadeUp">
      {/* 0. Compact Value Proposition & Fast Conversion Strip for New Visitors */}
      <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 px-3.5 py-2.5 text-white shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-300">
            <span>Ghép Kèo Cầu Lông Toàn Quốc</span>
          </span>
          <span className="hidden sm:inline text-white/30">•</span>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-200 font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>Bảo chứng cọc VietQR · Hoàn 100% nếu hủy trước hạn</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleNearMeClick}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 transition active:scale-95"
          >
            <Locate className={`h-3 w-3 ${locatingGps ? "animate-spin" : ""}`} />
            <span>{locatingGps ? "Đang định vị..." : "Kèo gần tôi"}</span>
          </button>
          <Link
            href="/sessions/create"
            className="inline-flex items-center gap-1 rounded-full bg-emerald-500 hover:bg-emerald-400 px-2.5 py-1 text-[11px] font-black text-slate-950 transition active:scale-95"
          >
            <PlusCircle className="h-3 w-3" />
            <span>Đăng kèo</span>
          </Link>
        </div>
      </div>

      {/* 1. Search Bar + Quick Filter Chips */}
      <div
        suppressHydrationWarning
        className="rounded-2xl border border-slate-200/90 bg-white p-2 sm:p-2.5 shadow-xs"
      >
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          {/* Main Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              suppressHydrationWarning
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Tìm tên sân, quận huyện, trình độ, chủ sân..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-7 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-400/20 transition"
            />
            {searchKeyword && (
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setSearchKeyword("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Quick Filter Chips Carousel */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0 scrollbar-none">
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setActiveChip("all")}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                activeChip === "all"
                  ? "bg-slate-900 text-white shadow-xs font-bold"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Tất cả
            </button>

            {/* Chip: Đã lưu (Saved) */}
            <button
              type="button"
              suppressHydrationWarning
              onClick={() =>
                setActiveChip(activeChip === "saved" ? "all" : "saved")
              }
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                activeChip === "saved"
                  ? "bg-amber-500 text-white shadow-xs"
                  : "border border-amber-300/80 bg-amber-50/70 text-amber-800 hover:bg-amber-100"
              }`}
            >
              <Bookmark
                className={`h-3 w-3 ${
                  activeChip === "saved"
                    ? "fill-white text-white"
                    : "fill-amber-600 text-amber-600"
                }`}
              />
              <span>Đã lưu</span>
              {savedCount > 0 && (
                <span
                  suppressHydrationWarning
                  className={`rounded-full px-1.5 py-0.2 text-[9.5px] font-black ${
                    activeChip === "saved"
                      ? "bg-white text-amber-700"
                      : "bg-amber-200 text-amber-900"
                  }`}
                >
                  {savedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={handleNearMeClick}
              className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                activeChip === "nearby"
                  ? "bg-sky-600 text-white shadow-xs"
                  : "border border-sky-200 bg-sky-50/80 text-sky-800 hover:bg-sky-100"
              }`}
            >
              <Locate
                className={`h-3 w-3 ${locatingGps ? "animate-spin" : ""}`}
              />
              <span>Gần tôi</span>
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={() =>
                setActiveChip(activeChip === "upcoming" ? "all" : "upcoming")
              }
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                activeChip === "upcoming"
                  ? "bg-emerald-600 text-white shadow-xs font-bold"
                  : "border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              ⚡ Sắp tới
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={() =>
                setActiveChip(activeChip === "today" ? "all" : "today")
              }
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                activeChip === "today"
                  ? "bg-emerald-600 text-white shadow-xs font-bold"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🔥 Hôm nay
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={() =>
                setActiveChip(activeChip === "tonight" ? "all" : "tonight")
              }
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                activeChip === "tonight"
                  ? "bg-emerald-600 text-white shadow-xs font-bold"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🌙 Tối nay
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={() =>
                setActiveChip(activeChip === "tomorrow" ? "all" : "tomorrow")
              }
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                activeChip === "tomorrow"
                  ? "bg-sky-600 text-white shadow-xs font-bold"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              📅 Ngày mai
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={() =>
                setActiveChip(activeChip === "escrow" ? "all" : "escrow")
              }
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                activeChip === "escrow"
                  ? "bg-emerald-600 text-white shadow-xs font-bold"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              💳 Cọc VietQR
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setActiveChip(activeChip === "tb" ? "all" : "tb")}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                activeChip === "tb"
                  ? "bg-emerald-600 text-white shadow-xs font-bold"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🏸 Trình TB/TB+
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={() =>
                setActiveChip(activeChip === "mixed" ? "all" : "mixed")
              }
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                activeChip === "mixed"
                  ? "bg-emerald-600 text-white shadow-xs font-bold"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              👥 Đôi Nam Nữ
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={() =>
                setActiveChip(activeChip === "available" ? "all" : "available")
              }
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                activeChip === "available"
                  ? "bg-emerald-600 text-white shadow-xs font-bold"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🟢 Còn chỗ
            </button>

            {/* Advanced Filters Trigger */}
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="ml-auto shrink-0 flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <SlidersHorizontal className="h-3 w-3 text-slate-500" />
              <span>Bộ lọc</span>
            </button>
          </div>
        </div>

        {/* GPS Radius Filter Strip (Visible when user location is active) */}
        {userCoords && (
          <div className="mt-2 pt-2 border-t border-sky-100 flex flex-wrap items-center justify-between gap-2 bg-sky-50/50 rounded-xl px-2.5 py-1.5 text-xs">
            <div className="flex items-center gap-1.5 text-sky-900 font-bold text-[11px]">
              <Locate className="h-3.5 w-3.5 text-sky-600" />
              <span>Bán kính quanh vị trí của bạn:</span>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {[
                { label: "Mọi khoảng cách", val: null },
                { label: "≤ 3 km", val: 3 },
                { label: "≤ 5 km", val: 5 },
                { label: "≤ 10 km", val: 10 },
                { label: "≤ 15 km", val: 15 },
              ].map((opt) => {
                const isSelected = radiusKm === opt.val;
                return (
                  <button
                    key={String(opt.val)}
                    type="button"
                    onClick={() => setRadiusKm(opt.val)}
                    className={`rounded-lg px-2 py-0.5 text-[10.5px] font-bold transition ${
                      isSelected
                        ? "bg-sky-600 text-white shadow-2xs"
                        : "bg-white text-sky-800 border border-sky-200 hover:bg-sky-100"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setUserCoords(null);
                  setRadiusKm(null);
                  if (activeChip === "nearby") setActiveChip("all");
                }}
                className="ml-1 text-[10.5px] font-semibold text-slate-400 hover:text-rose-600 px-1"
                title="Tắt định vị GPS"
              >
                ✕ Tắt GPS
              </button>
            </div>
          </div>
        )}

        {/* Expandable Advanced Filters */}
        {showAdvancedFilters && (
          <div className="mt-2.5 border-t border-slate-100 pt-2.5">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              <label className="text-[11px] text-slate-600 font-medium">
                Tỉnh / Thành phố
                <select
                  value={uiFilters.city}
                  onChange={(e) => updateUiFilter("city", e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-400 cursor-pointer"
                >
                  <option value="">Tất cả tỉnh thành</option>
                  <optgroup label="Tỉnh thành tiêu biểu">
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
              </label>

              <label className="text-[11px] text-slate-600 font-medium">
                Quận / Huyện
                <input
                  list="home-district-options"
                  value={uiFilters.district}
                  onChange={(e) => updateUiFilter("district", e.target.value)}
                  placeholder="Quận 10, Tân Bình, Cầu Giấy..."
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-400"
                />
                <datalist id="home-district-options">
                  {getDistricts(uiFilters.city).map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </label>

              <label className="text-[11px] text-slate-600 font-medium">
                Trình độ
                <select
                  value={uiFilters.skillLevel}
                  onChange={(e) => updateUiFilter("skillLevel", e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-400 cursor-pointer"
                >
                  <option value="">Tất cả trình độ</option>
                  {Array.from(new Set(SKILL_OPTIONS.map((s) => s.group))).map(
                    (group) => (
                      <optgroup key={group} label={group}>
                        {SKILL_OPTIONS.filter((s) => s.group === group).map(
                          (s) => (
                            <option key={s.value} value={s.value}>
                              {s.value} ({s.desc.split(" · ")[0]})
                            </option>
                          ),
                        )}
                      </optgroup>
                    ),
                  )}
                </select>
              </label>

              <label className="text-[11px] text-slate-600 font-medium">
                Loại trận
                <select
                  value={uiFilters.matchType}
                  onChange={(e) => updateUiFilter("matchType", e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-400 cursor-pointer"
                >
                  <option value="">Tất cả loại trận</option>
                  <option value="doubles">Đôi thường</option>
                  <option value="mixed doubles">Đôi nam nữ</option>
                  <option value="singles">Đơn</option>
                </select>
              </label>

              <div className="flex items-end gap-1.5">
                <button
                  type="button"
                  onClick={applyAdvancedFilters}
                  className="flex-1 rounded-lg bg-emerald-500 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 transition"
                >
                  Áp dụng
                </button>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="rounded-lg border border-slate-200 py-1.5 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
                >
                  Đặt lại
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 7-Day Quick Date Strip */}
        <div
          suppressHydrationWarning
          className="mt-2 pt-2 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5"
        >
          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setSelectedDateKey("")}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left transition ${
              selectedDateKey === ""
                ? "bg-emerald-600 text-white shadow-xs"
                : "border border-slate-200/80 bg-slate-50/70 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5 shrink-0" />
            <div className="leading-tight">
              <div className="text-[10.5px] font-bold">Mọi ngày</div>
              <div
                className={`text-[9px] font-medium ${
                  selectedDateKey === "" ? "text-emerald-100" : "text-slate-400"
                }`}
              >
                7 ngày tới
              </div>
            </div>
          </button>

          {mounted &&
            sevenDaysStrip.map((item) => {
              const isSelected = selectedDateKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    setSelectedDateKey(isSelected ? "" : item.key)
                  }
                  className={`shrink-0 flex items-center gap-2 rounded-xl border px-2.5 py-1 text-left transition active:scale-95 ${
                    isSelected
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                      : item.count > 0
                        ? "border-slate-200/90 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/40"
                        : "border-slate-100 bg-slate-50/50 text-slate-400 hover:bg-slate-100"
                  }`}
                >
                  <div className="leading-tight">
                    <div
                      className={`text-[10.5px] font-extrabold ${
                        isSelected
                          ? "text-white"
                          : item.isWeekend
                            ? "text-rose-600"
                            : "text-slate-800"
                      }`}
                    >
                      {item.label}
                    </div>
                    <div
                      className={`text-[9.5px] font-medium ${
                        isSelected ? "text-emerald-100" : "text-slate-400"
                      }`}
                    >
                      {item.dayMonth}
                    </div>
                  </div>
                  {item.count > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[9.5px] font-black ${
                        isSelected
                          ? "bg-white text-emerald-700"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
        </div>
      </div>

      {/* 2. Toolbar: Count, Map Mode Switcher & View Switcher */}
      <div
        suppressHydrationWarning
        className="flex flex-wrap items-center justify-between gap-2 pt-0.5"
      >
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
          <h1 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
            {mapMode === "venues"
              ? "Mạng Lưới Sân Cầu Lông"
              : "Kèo Cầu Lông Đang Mở"}
          </h1>
          <span
            suppressHydrationWarning
            className="rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-black text-emerald-800"
          >
            {mapMode === "venues"
              ? `${filteredDirectoryVenues.length} sân`
              : `${filteredSessions.length} kèo`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Mode Switcher: Kèo Đang Mở vs Tất Cả Sân Cầu Lông */}
          <div className="flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setMapMode("sessions");
                setSelectedSessionId(null);
              }}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                mapMode === "sessions"
                  ? "bg-white text-emerald-800 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <span>🏸 Kèo đang mở</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMapMode("venues");
                setSelectedSessionId(null);
              }}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                mapMode === "venues"
                  ? "bg-white text-teal-800 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Building2 className="h-3 w-3 text-teal-600" />
              <span>Bản đồ Sân</span>
            </button>
          </div>

          {/* List vs Grid Switcher (Desktop/Mobile List) */}
          {mapMode === "sessions" && (
            <div className="flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200/80">
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setViewMode("list")}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  viewMode === "list"
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
                title="Danh sách ngang gọn"
              >
                <LayoutList className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Danh sách</span>
              </button>
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  viewMode === "grid"
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
                title="Lưới 2 cột gọn"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lưới</span>
              </button>
            </div>
          )}

          {/* Mobile Map vs Cards Toggle */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              suppressHydrationWarning
              onClick={() =>
                setMobileView(mobileView === "list" ? "map" : "list")
              }
              className="flex items-center gap-1 rounded-xl border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 shadow-xs transition hover:bg-emerald-50 active:scale-95"
            >
              {mobileView === "list" ? (
                <>
                  <MapIcon className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Xem Bản đồ</span>
                </>
              ) : (
                <>
                  <List className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Xem Danh sách</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Split-View Layout (Cards on Left + Interactive Map on Right) */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
        {/* Left Column: Match Cards or Venues Directory */}
        <div
          className={`space-y-2 sm:space-y-2.5 ${
            desktopMapExpanded ? "lg:col-span-5" : "lg:col-span-7"
          } ${mobileView === "map" ? "hidden lg:block" : "block"}`}
        >
          {mapMode === "venues" ? (
            /* VENUES DIRECTORY LIST */
            <div className="space-y-2.5">
              {filteredDirectoryVenues.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <span className="text-3xl">🏟️</span>
                  <h3 className="mt-2 text-sm font-bold text-slate-800">
                    Không tìm thấy sân cầu lông trong khu vực này
                  </h3>
                  <p className="mt-1 max-w-xs text-xs text-slate-500">
                    Hãy thử thu nhỏ bản đồ, tắt lọc khung bản đồ hoặc chọn quận
                    khác.
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="mt-3 rounded-full bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-700 transition"
                  >
                    Đặt lại bộ lọc
                  </button>
                </div>
              ) : (
                filteredDirectoryVenues.map((venue: any, idx: number) => {
                  const vId = String(venue.id ?? venue._id ?? `venue-${idx}`);
                  const isSelected = selectedSessionId === vId;

                  return (
                    <div
                      key={vId}
                      onMouseEnter={() => setSelectedSessionId(vId)}
                      onClick={() => setSelectedSessionId(vId)}
                      className={`cursor-pointer rounded-2xl border bg-white p-3.5 shadow-xs transition-all duration-200 hover:border-teal-400 hover:shadow-md ${
                        isSelected
                          ? "border-teal-500 ring-2 ring-teal-500/70 bg-teal-50/20"
                          : "border-slate-200/90"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-md bg-teal-50 border border-teal-200/80 px-1.5 py-0.5 text-[10px] font-bold text-teal-800">
                              🏟️ {venue.courtCount || 4} sân
                            </span>
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 border border-amber-200/70 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                              {Number(venue.rating || 4.6).toFixed(1)}
                            </span>
                            {venue.distKm !== null && (
                              <span className="rounded-md bg-sky-50 border border-sky-200/70 px-1.5 py-0.5 text-[10px] font-bold text-sky-700">
                                📍 {formatDistanceKm(venue.distKm)} · ~
                                {estimateTravelMinutes(venue.distKm)}p
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                            {venue.name}
                          </h3>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 truncate">
                            <MapPin className="h-3 w-3 text-teal-600 shrink-0" />
                            <span className="truncate">
                              {venue.address ||
                                `${venue.district}, ${venue.city}`}
                            </span>
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <span className="text-xs font-extrabold text-teal-700 block">
                            {(
                              venue.priceRange?.min || 70000
                            ).toLocaleString("vi-VN")}
                            đ+
                          </span>
                          <span className="text-[9.5px] text-slate-400">
                            / giờ thuê sân
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span>
                            🕒 {venue.openingHours?.open || "06:00"} -{" "}
                            {venue.openingHours?.close || "22:30"}
                          </span>
                          {venue.phone && (
                            <span className="inline-flex items-center gap-0.5 text-slate-600">
                              <Phone className="h-3 w-3 text-slate-400" />
                              {venue.phone}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/sessions/create?venueId=${encodeURIComponent(
                              vId,
                            )}&venueName=${encodeURIComponent(
                              venue.name,
                            )}&district=${encodeURIComponent(
                              venue.district || "",
                            )}&city=${encodeURIComponent(
                              venue.city || "Hồ Chí Minh",
                            )}&lat=${venue.resolvedLat}&lng=${
                              venue.resolvedLng
                            }`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-xl bg-teal-600 hover:bg-teal-700 px-2.5 py-1 text-[11px] font-bold text-white transition"
                          >
                            <PlusCircle className="h-3 w-3" />
                            <span>Tạo kèo tại sân</span>
                          </Link>

                          <a
                            href={
                              venue.googleMapsUrl ||
                              `https://www.google.com/maps/dir/?api=1&destination=${venue.resolvedLat},${venue.resolvedLng}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition"
                          >
                            <Navigation className="h-3 w-3 text-teal-600" />
                            <span>Chỉ đường</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : sessionsQuery.isLoading ? (
            <div className="flex flex-col gap-2.5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="flex items-stretch gap-3 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-xs animate-pulse"
                >
                  <div className="w-24 sm:w-28 h-24 rounded-xl bg-slate-200 shrink-0" />
                  <div className="flex-1 flex flex-col justify-between py-1 space-y-2">
                    <div className="flex justify-between">
                      <div className="h-4 w-28 rounded bg-slate-200" />
                      <div className="h-4 w-16 rounded bg-slate-100" />
                    </div>
                    <div className="h-4 w-3/4 rounded bg-slate-200" />
                    <div className="h-3 w-1/2 rounded bg-slate-100" />
                    <div className="flex justify-between pt-1">
                      <div className="h-4 w-20 rounded bg-slate-200" />
                      <div className="h-4 w-12 rounded bg-slate-100" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredSessions.length === 0 ? (
            activeChip === "saved" ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-amber-300 bg-amber-50/40 p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 mb-2 border border-amber-200">
                  <Bookmark className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  Bạn chưa lưu kèo nào
                </h3>
                <p className="mt-1 max-w-xs text-xs text-slate-500 leading-relaxed">
                  Khi lướt các buổi chơi, hãy bấm biểu tượng lưu (🔖) trên thẻ
                  kèo để xem lại sau bất cứ lúc nào!
                </p>
                <button
                  type="button"
                  onClick={() => setActiveChip("all")}
                  className="mt-3.5 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 transition shadow-sm"
                >
                  Xem tất cả các kèo
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <span className="text-3xl">🏸</span>
                <h3 className="mt-2 text-sm font-bold text-slate-800">
                  Không tìm thấy buổi chơi nào
                </h3>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  {filterByMapBounds
                    ? "Không có kèo nào trong vùng bản đồ đang mở. Hãy kéo/thu nhỏ bản đồ hoặc tắt lọc khung bản đồ."
                    : "Hãy thử chọn quận khác, xóa từ khóa tìm kiếm hoặc bấm đặt lại bộ lọc."}
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-3 rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 transition"
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            )
          ) : viewMode === "list" ? (
            /* LIST VIEW: Compact Horizontal Cards */
            <div className="flex flex-col gap-2 sm:gap-2.5">
              {filteredSessions.map((session: any, idx: number) => {
                const sId = String(
                  session.id ?? session._id ?? session.slug ?? `session-${idx}`,
                );
                const isSelected = selectedSessionId === sId;
                const [lat, lng] = getSessionCoords(session);
                const distKm = userCoords
                  ? getDistanceKm(userCoords[0], userCoords[1], lat, lng)
                  : null;

                return (
                  <div
                    key={sId}
                    onMouseEnter={() => setSelectedSessionId(sId)}
                    className={`relative transition-all duration-200 ${
                      isSelected
                        ? "ring-2 ring-emerald-500/80 rounded-2xl scale-[1.005]"
                        : ""
                    }`}
                  >
                    {distKm !== null && (
                      <div className="mb-1 flex items-center justify-between px-2 text-[10.5px] font-bold text-sky-700">
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-200/80 px-2 py-0.5">
                          📍 Cách bạn {formatDistanceKm(distKm)} · ~
                          {estimateTravelMinutes(distKm)} phút đi xe
                        </span>
                      </div>
                    )}
                    <MatchCard session={session} layout="horizontal" />
                  </div>
                );
              })}
            </div>
          ) : (
            /* GRID VIEW: 2-Column Compact Grid */
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              {filteredSessions.map((session: any, idx: number) => {
                const sId = String(
                  session.id ?? session._id ?? session.slug ?? `session-${idx}`,
                );
                const isSelected = selectedSessionId === sId;

                return (
                  <div
                    key={sId}
                    onMouseEnter={() => setSelectedSessionId(sId)}
                    className={`transition-all duration-200 ${
                      isSelected
                        ? "ring-2 ring-emerald-500/80 rounded-2xl scale-[1.01]"
                        : ""
                    }`}
                  >
                    <MatchCard session={session} layout="grid" />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Sticky Interactive Leaflet Map */}
        <div
          className={`${
            desktopMapExpanded ? "lg:col-span-7" : "lg:col-span-5"
          } ${mobileView === "list" ? "hidden lg:block" : "block"}`}
        >
          <div className="sticky top-16 sm:top-20 space-y-1.5">
            {/* Map Control Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs shadow-2xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>
                  {mapMode === "venues"
                    ? `Bản đồ Sân (${mapVenues.length})`
                    : `Bản đồ Kèo (${mapVenues.length})`}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Filter by Map Bounds Toggle */}
                <button
                  type="button"
                  onClick={() => setFilterByMapBounds((prev) => !prev)}
                  title="Tự động lọc danh sách theo vùng bản đồ đang nhìn thấy"
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                    filterByMapBounds
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <Compass className="h-3 w-3" />
                  <span>Lọc theo khung hình</span>
                </button>

                {/* Desktop Expand/Shrink Map Column Toggle */}
                <button
                  type="button"
                  onClick={() => setDesktopMapExpanded((prev) => !prev)}
                  title={
                    desktopMapExpanded
                      ? "Thu gọn cột bản đồ"
                      : "Mở rộng cột bản đồ lớn hơn"
                  }
                  className="hidden lg:inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  {desktopMapExpanded ? (
                    <>
                      <Minimize2 className="h-3 w-3 text-slate-500" />
                      <span>Chia cân đối</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3 w-3 text-emerald-600" />
                      <span>Mở rộng bản đồ</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <MapWrapper
              venues={mapVenues}
              selectedId={selectedSessionId}
              onSelectVenue={(id) => setSelectedSessionId(id || null)}
              externalUserLocation={userCoords}
              onUserLocationChange={(coords) => {
                setUserCoords(coords);
              }}
              radiusKm={radiusKm}
              onBoundsChange={(b) => setMapBounds(b)}
              className="h-[calc(100vh-9.5rem)] min-h-[440px] w-full rounded-2xl"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomePageContent />
    </Suspense>
  );
}
