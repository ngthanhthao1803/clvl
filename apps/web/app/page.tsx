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
  Navigation,
  Star,
  Phone,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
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

function normalizeViText(value: string) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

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

  // Map-specific & list states
  const [mapMode, setMapMode] = useState<"sessions" | "venues">("sessions");
  const [sortBy, setSortBy] = useState<
    "soonest" | "nearest" | "cheapest" | "most_slots"
  >("soonest");
  const [showPastSessions, setShowPastSessions] = useState(false);
  const [filterByMapBounds, setFilterByMapBounds] = useState(false);
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [radiusKm, setRadiusKm] = useState<number | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [visibleVenueCount, setVisibleVenueCount] = useState(30);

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
      setMapMode("venues");
    } else if (tab === "list") {
      setMobileView("list");
      setMapMode("sessions");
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
    ],
    queryFn: async () => {
      try {
        const res = await venuesApi.listVenues({
          city: appliedFilters.city || undefined,
          district: appliedFilters.district || undefined,
          limit: 2000,
        });
        const list = res.data?.data?.venues;
        if (Array.isArray(list) && list.length > 0) {
          return list;
        }
      } catch {}
      return fallbackVenuesDirectory;
    },
    enabled: mapMode === "venues",
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    setVisibleVenueCount(30);
  }, [
    appliedFilters.city,
    appliedFilters.district,
    searchKeyword,
    radiusKm,
    filterByMapBounds,
    mapMode,
  ]);

  const handleNearMeClick = () => {
    if (activeChip === "nearby") {
      setActiveChip("all");
      setRadiusKm(null);
      if (sortBy === "nearest") setSortBy("soonest");
      return;
    }
    if (userCoords) {
      setActiveChip("nearby");
      setSortBy("nearest");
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
        setSortBy("nearest");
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
          "Vui lòng cấp quyền vị trí hoặc chọn Tỉnh/Thành phố, Quận/Huyện.",
        );
      },
      { enableHighAccuracy: true, timeout: 7000 },
    );
  };

  const handleSortChange = (
    nextSort: "soonest" | "nearest" | "cheapest" | "most_slots",
  ) => {
    setSortBy(nextSort);
    if (nextSort === "nearest" && !userCoords) {
      handleNearMeClick();
    }
  };

  const handleCityChange = (nextCity: string) => {
    setUiFilters((curr) => ({ ...curr, city: nextCity, district: "" }));
    setAppliedFilters((curr) => ({ ...curr, city: nextCity, district: "" }));
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setUiFilters((curr) => ({ ...curr, district: nextDistrict }));
    setAppliedFilters((curr) => ({ ...curr, district: nextDistrict }));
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
  const isPastSessionCheck = (s: any) => {
    const matchStart = new Date(s.datetime).getTime();
    if (Number.isNaN(matchStart)) return false;
    const matchEnd = matchStart + (s.duration || 120) * 60 * 1000;
    return Date.now() > matchEnd || s.status === "completed";
  };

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

    const toLocalDateKey = (dateObj: Date) => {
      const y = dateObj.getFullYear();
      const m = String(dateObj.getMonth() + 1).padStart(2, "0");
      const d = String(dateObj.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    };

    // City & District client-side guard (for fallback data consistency)
    if (appliedFilters.city) {
      const targetCity = appliedFilters.city.toLowerCase().trim();
      list = list.filter((s) =>
        String(s.city || "")
          .toLowerCase()
          .includes(targetCity),
      );
    }
    if (appliedFilters.district) {
      const targetDist = appliedFilters.district.toLowerCase().trim();
      list = list.filter((s) =>
        String(s.district || "")
          .toLowerCase()
          .includes(targetDist),
      );
    }

    // Keyword search
    if (searchKeyword.trim()) {
      const q = searchKeyword.toLowerCase().trim();
      list = list.filter(
        (s) =>
          (s.title || "").toLowerCase().includes(q) ||
          (s.venueName || "").toLowerCase().includes(q) ||
          (s.district || "").toLowerCase().includes(q) ||
          (s.host?.name || "").toLowerCase().includes(q) ||
          (s.shuttlecock || "").toLowerCase().includes(q) ||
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
    if (activeChip === "tonight") {
      list = list.filter((s) => {
        const d = new Date(s.datetime);
        if (!Number.isNaN(d.getTime())) {
          return isTodaySession(s) && d.getHours() >= 18;
        }
        const str = String(s.datetime || "").toLowerCase();
        return str.includes("tối");
      });
    } else if (activeChip === "escrow") {
      list = list.filter((s) => s.depositRequired);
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

    // Smart Sorting
    return list.slice().sort((a, b) => {
      const pastA = isPastSession(a);
      const pastB = isPastSession(b);
      if (pastA !== pastB) return pastA ? 1 : -1;

      if (sortBy === "cheapest") {
        return (a.price ?? 0) - (b.price ?? 0);
      }

      if (sortBy === "most_slots") {
        const slotsA = Math.max(
          0,
          (a.maxPlayers || 8) - (a.currentPlayers ?? a.currentPlayersCount ?? 0),
        );
        const slotsB = Math.max(
          0,
          (b.maxPlayers || 8) - (b.currentPlayers ?? b.currentPlayersCount ?? 0),
        );
        return slotsB - slotsA;
      }

      if ((sortBy === "nearest" || activeChip === "nearby" || radiusKm) && userCoords) {
        const [latA, lngA] = getSessionCoords(a);
        const [latB, lngB] = getSessionCoords(b);
        const distA = getDistanceKm(userCoords[0], userCoords[1], latA, lngA);
        const distB = getDistanceKm(userCoords[0], userCoords[1], latB, lngB);
        return distA - distB;
      }

      const timeA = new Date(a.datetime).getTime() || 0;
      const timeB = new Date(b.datetime).getTime() || 0;
      return pastA ? timeB - timeA : timeA - timeB;
    });
  }, [
    sessionsQuery.data,
    appliedFilters.city,
    appliedFilters.district,
    searchKeyword,
    activeChip,
    selectedDateKey,
    savedIds,
    getSavedList,
    userCoords,
    radiusKm,
    filterByMapBounds,
    mapBounds,
    sortBy,
  ]);

  const { activeSessions, pastSessions } = useMemo(() => {
    const active: any[] = [];
    const past: any[] = [];
    filteredSessions.forEach((s) => {
      if (isPastSessionCheck(s)) {
        past.push(s);
      } else {
        active.push(s);
      }
    });
    return { activeSessions: active, pastSessions: past };
  }, [filteredSessions]);

  const displayedSessions = useMemo(() => {
    if (activeChip === "saved" || selectedDateKey !== "") {
      return filteredSessions;
    }
    return activeSessions;
  }, [activeChip, selectedDateKey, filteredSessions, activeSessions]);

  const mapSessionsSource = useMemo(() => {
    if (displayedSessions.length > 0) return displayedSessions;
    return showPastSessions ? pastSessions : [];
  }, [displayedSessions, showPastSessions, pastSessions]);

  // Filtered Venues Directory when in "venues" map mode
  const filteredDirectoryVenues = useMemo(() => {
    let list = (venuesDirectoryQuery.data ?? []) as any[];
    if (searchKeyword.trim()) {
      const q = normalizeViText(searchKeyword);
      list = list.filter((v) => {
        const haystack = normalizeViText(
          `${v.name || ""} ${v.address || ""} ${v.district || ""} ${v.city || ""}`,
        );
        return haystack.includes(q);
      });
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

    return mapSessionsSource.map((s) => {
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
  }, [mapMode, mapSessionsSource, filteredDirectoryVenues]);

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
    setSortBy("soonest");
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
    <div suppressHydrationWarning className="space-y-4 pb-20">
      {/* 1. Structured Search & Filter Bar */}
      <div
        suppressHydrationWarning
        className="rounded-sm border border-slate-300/90 bg-white p-3 space-y-2.5 dark:border-slate-700/90 dark:bg-slate-900"
      >
        {/* Row 1: Search + Area Selectors + Primary Utility Actions */}
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              suppressHydrationWarning
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="Tìm tên sân, loại cầu, khu vực hoặc tên chủ kèo..."
              className="w-full rounded-sm border border-slate-300 bg-white py-2 pl-9 pr-8 text-xs sm:text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 transition-colors"
            />
            {searchKeyword && (
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setSearchKeyword("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {/* Inline City selector */}
            <select
              aria-label="Chọn Tỉnh / Thành phố"
              value={appliedFilters.city}
              onChange={(e) => handleCityChange(e.target.value)}
              className="rounded-sm border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-emerald-500 cursor-pointer max-w-[155px]"
            >
              <option value="">Toàn quốc</option>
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

            {/* Inline District selector (visible once a city is chosen) */}
            {appliedFilters.city && (
              <select
                aria-label="Chọn Quận / Huyện"
                value={appliedFilters.district}
                onChange={(e) => handleDistrictChange(e.target.value)}
                className="rounded-sm border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-emerald-500 cursor-pointer max-w-[145px]"
              >
                <option value="">Tất cả quận/huyện</option>
                {getDistricts(appliedFilters.city).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              suppressHydrationWarning
              onClick={handleNearMeClick}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-2 text-xs font-semibold transition-colors ${
                activeChip === "nearby"
                  ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              <Locate
                className={`h-3.5 w-3.5 ${locatingGps ? "animate-spin" : ""}`}
              />
              <span>{locatingGps ? "Đang định vị..." : "Gần tôi"}</span>
            </button>

            {/* Mobile-only Saved button (Desktop Navbar already has Bookmark) */}
            <button
              type="button"
              suppressHydrationWarning
              onClick={() =>
                setActiveChip(activeChip === "saved" ? "all" : "saved")
              }
              className={`md:hidden inline-flex items-center gap-1.5 rounded-sm border px-3 py-2 text-xs font-semibold transition-colors ${
                activeChip === "saved"
                  ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${
                  activeChip === "saved"
                    ? "fill-current"
                    : savedCount > 0
                      ? "fill-amber-500 text-amber-600 dark:text-amber-400"
                      : ""
                }`}
              />
              <span>Đã lưu</span>
              {savedCount > 0 && (
                <span
                  suppressHydrationWarning
                  className={`rounded-sm px-1 text-[10px] font-bold tabular-nums ${
                    activeChip === "saved"
                      ? "bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-950"
                      : "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                  }`}
                >
                  {savedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-2 text-xs font-semibold transition-colors ${
                showAdvancedFilters ||
                appliedFilters.skillLevel ||
                appliedFilters.matchType
                  ? "border-slate-900 bg-slate-100 text-slate-900 dark:border-emerald-500 dark:bg-slate-800 dark:text-slate-100"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <span>Bộ lọc</span>
            </button>
          </div>
        </div>

        {/* Row 2: Crisp Quick Filters + Sort Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            {[
              { id: "all", label: "Tất cả" },
              { id: "available", label: "Còn chỗ" },
              { id: "tonight", label: "Tối nay" },
              { id: "escrow", label: "Cọc VietQR" },
              { id: "tb", label: "Trình TB / TB+" },
              { id: "mixed", label: "Đôi Nam Nữ" },
            ].map((chip) => {
              const active = activeChip === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  suppressHydrationWarning
                  onClick={() =>
                    setActiveChip(
                      chip.id === "all"
                        ? "all"
                        : active
                          ? "all"
                          : (chip.id as any),
                    )
                  }
                  className={`shrink-0 rounded-sm border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white font-semibold dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-400 hover:bg-white hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800 dark:hover:text-white"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {mapMode === "sessions" && (
            <div className="inline-flex items-center gap-1.5 shrink-0">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
              <select
                aria-label="Sắp xếp kèo"
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value as any)}
                className="rounded-sm border border-slate-200 bg-slate-50 px-2 py-1 text-[11.5px] font-medium text-slate-700 outline-none hover:border-slate-400 focus:border-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-500 dark:focus:border-emerald-500 cursor-pointer"
              >
                <option value="soonest">Sắp diễn ra</option>
                <option value="nearest">Gần tôi nhất</option>
                <option value="cheapest">Giá thấp nhất</option>
                <option value="most_slots">Còn nhiều chỗ</option>
              </select>
            </div>
          )}
        </div>

        {/* GPS Radius Filter Strip */}
        {userCoords && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/70">
            <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-semibold text-[11.5px]">
              <Locate className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Bán kính quanh vị trí của bạn:</span>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {[
                { label: "Tất cả", val: null },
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
                    className={`rounded-sm px-2 py-0.5 text-[11px] font-semibold transition-colors tabular-nums ${
                      isSelected
                        ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950"
                        : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-700"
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
                className="ml-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 px-1"
              >
                Tắt GPS
              </button>
            </div>
          </div>
        )}

        {/* Expandable Advanced Filters (Skill + Match Type) */}
        {showAdvancedFilters && (
          <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
            <div className="grid gap-2.5 sm:grid-cols-3">
              <label className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold">
                Trình độ
                <select
                  value={uiFilters.skillLevel}
                  onChange={(e) => updateUiFilter("skillLevel", e.target.value)}
                  className="mt-1 w-full rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-emerald-500 cursor-pointer"
                >
                  <option value="">Tất cả trình độ</option>
                  {Array.from(new Set(SKILL_OPTIONS.map((s) => s.group))).map(
                    (group) => (
                      <optgroup key={group} label={group}>
                        {SKILL_OPTIONS.filter((s) => s.group === group).map(
                          (s) => (
                            <option key={s.value} value={s.value}>
                              {s.value} {s.desc ? `(${s.desc.split(" · ")[0]})` : ""}
                            </option>
                          ),
                        )}
                      </optgroup>
                    ),
                  )}
                </select>
              </label>

              <label className="text-[11px] text-slate-600 dark:text-slate-400 font-semibold">
                Loại trận
                <select
                  value={uiFilters.matchType}
                  onChange={(e) => updateUiFilter("matchType", e.target.value)}
                  className="mt-1 w-full rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-emerald-500 cursor-pointer"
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
                  className="flex-1 rounded-sm bg-emerald-700 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors"
                >
                  Áp dụng
                </button>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="rounded-sm border border-slate-300 bg-white py-1.5 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                >
                  Đặt lại
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Row 3: 7-Day Schedule Strip */}
        <div
          suppressHydrationWarning
          className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none"
        >
          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setSelectedDateKey("")}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 text-left transition-colors ${
              selectedDateKey === ""
                ? "border-emerald-700 bg-emerald-700 text-white dark:border-emerald-600 dark:bg-emerald-600"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-white hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:border-slate-500"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5 shrink-0" />
            <div className="leading-tight">
              <div className="text-[11px] font-semibold">Mọi ngày</div>
              <div
                className={`text-[9.5px] ${
                  selectedDateKey === "" ? "text-emerald-100" : "text-slate-400 dark:text-slate-500"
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
                  className={`shrink-0 flex items-center gap-2 rounded-sm border px-2.5 py-1 text-left transition-colors tabular-nums ${
                    isSelected
                      ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950"
                      : item.count > 0
                        ? "border-slate-300 bg-white text-slate-800 hover:border-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-500"
                        : "border-slate-200 bg-slate-50 text-slate-400 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="leading-tight">
                    <div
                      className={`text-[11px] font-semibold ${
                        isSelected
                          ? "text-white dark:text-slate-950"
                          : item.isWeekend
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {item.label}
                    </div>
                    <div
                      className={`text-[10px] ${
                        isSelected
                          ? "text-slate-300 dark:text-slate-600"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {item.dayMonth}
                    </div>
                  </div>
                  {item.count > 0 && (
                    <span
                      className={`rounded-sm px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                        isSelected
                          ? "bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-950"
                          : "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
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

      {/* 2. Section Toolbar */}
      <div
        suppressHydrationWarning
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2">
          <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {mapMode === "venues"
              ? "Danh sách sân cầu lông"
              : "Kèo cầu lông đang mở"}
          </h1>
          <span
            suppressHydrationWarning
            className="rounded-sm border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 tabular-nums"
          >
            {mapMode === "venues"
              ? `${filteredDirectoryVenues.length.toLocaleString("vi-VN")} sân`
              : `${displayedSessions.length.toLocaleString("vi-VN")} kèo`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher */}
          <div className="inline-flex items-center rounded-sm border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => {
                setMapMode("sessions");
                setSelectedSessionId(null);
              }}
              className={`rounded-sm px-2.5 py-1 text-xs font-semibold transition-colors ${
                mapMode === "sessions"
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              Kèo đang mở
            </button>
            <button
              type="button"
              onClick={() => {
                setMapMode("venues");
                setSelectedSessionId(null);
              }}
              className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-semibold transition-colors ${
                mapMode === "venues"
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Bản đồ sân</span>
            </button>
          </div>

          {/* List vs Grid Switcher */}
          {mapMode === "sessions" && (
            <div className="inline-flex items-center rounded-sm border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-semibold transition-colors ${
                  viewMode === "list"
                    ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
                title="Xem danh sách"
              >
                <LayoutList className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Danh sách</span>
              </button>
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setViewMode("grid")}
                className={`inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-semibold transition-colors ${
                  viewMode === "grid"
                    ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
                title="Xem dạng lưới"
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
              className="inline-flex items-center gap-1.5 rounded-sm border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {mobileView === "list" ? (
                <>
                  <MapIcon className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Bản đồ</span>
                </>
              ) : (
                <>
                  <List className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Danh sách</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Split-View Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Column */}
        <div
          className={`space-y-2.5 lg:col-span-7 ${
            mobileView === "map" ? "hidden lg:block" : "block"
          }`}
        >
          {mapMode === "venues" ? (
            <div className="space-y-2.5">
              {venuesDirectoryQuery.isLoading ? (
                <div className="flex flex-col gap-2.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className="rounded-sm border border-slate-300 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900 animate-pulse space-y-2.5"
                    >
                      <div className="flex justify-between">
                        <div className="flex gap-1.5">
                          <div className="h-4 w-14 rounded-sm bg-slate-200 dark:bg-slate-800" />
                          <div className="h-4 w-12 rounded-sm bg-slate-100 dark:bg-slate-800" />
                        </div>
                        <div className="h-4 w-16 rounded-sm bg-slate-200 dark:bg-slate-800" />
                      </div>
                      <div className="h-4 w-2/3 rounded-sm bg-slate-200 dark:bg-slate-800" />
                      <div className="h-3 w-4/5 rounded-sm bg-slate-100 dark:bg-slate-800" />
                    </div>
                  ))}
                </div>
              ) : filteredDirectoryVenues.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                  <Building2 className="h-7 w-7 text-slate-400 dark:text-slate-500" />
                  <h3 className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Không tìm thấy sân cầu lông trong khu vực này
                  </h3>
                  <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                    Hãy thử thu nhỏ bản đồ, tắt lọc khung hình hoặc chọn quận khác.
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="mt-3 rounded-sm bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white transition-colors"
                  >
                    Đặt lại bộ lọc
                  </button>
                </div>
              ) : (
                <>
                  {filteredDirectoryVenues
                    .slice(0, visibleVenueCount)
                    .map((venue: any, idx: number) => {
                      const vId = String(venue.id ?? venue._id ?? `venue-${idx}`);
                      const isSelected = selectedSessionId === vId;

                      return (
                        <div
                          key={vId}
                          onMouseEnter={() => setSelectedSessionId(vId)}
                          onClick={() => setSelectedSessionId(vId)}
                          className={`cursor-pointer rounded-sm border bg-white p-3.5 transition-colors dark:bg-slate-900 ${
                            isSelected
                              ? "border-slate-900 bg-slate-50/40 dark:border-emerald-500 dark:bg-slate-800/60"
                              : "border-slate-300/90 hover:border-slate-500 dark:border-slate-700/90 dark:hover:border-slate-500"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded-sm bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 tabular-nums">
                                  {venue.courtCount || 4} sân
                                </span>
                                <span className="inline-flex items-center gap-0.5 rounded-sm bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 tabular-nums">
                                  <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                                  {Number(venue.rating || 4.6).toFixed(1)}
                                </span>
                                {venue.distKm !== null && (
                                  <span className="rounded-sm bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 tabular-nums">
                                    {formatDistanceKm(venue.distKm)} · ~
                                    {estimateTravelMinutes(venue.distKm)}p
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-1.5 text-[13.5px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                                <Link
                                  href={`/venues/${encodeURIComponent(vId)}` as any}
                                  onClick={(e) => e.stopPropagation()}
                                  className="hover:text-emerald-700 dark:hover:text-emerald-400 hover:underline transition-colors"
                                >
                                  {venue.name}
                                </Link>
                              </h3>
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                                <MapPin className="h-3 w-3 text-slate-400 dark:text-slate-500 shrink-0" />
                                <span className="truncate">
                                  {venue.address ||
                                    `${venue.district}, ${venue.city}`}
                                </span>
                              </p>
                            </div>

                            <div className="shrink-0 text-right tabular-nums">
                              <span className="text-xs sm:text-[13px] font-bold text-emerald-700 dark:text-emerald-400 block">
                                {(
                                  venue.priceRange?.min || 70000
                                ).toLocaleString("vi-VN")}
                                đ+
                              </span>
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                / giờ
                              </span>
                            </div>
                          </div>

                          <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              <span>
                                {venue.openingHours?.open || "06:00"} –{" "}
                                {venue.openingHours?.close || "22:30"}
                              </span>
                              {venue.phone && (
                                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                                  <Phone className="h-3 w-3 text-slate-400 dark:text-slate-500" />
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
                                className="inline-flex items-center gap-1 rounded-sm bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors"
                              >
                                <PlusCircle className="h-3 w-3" />
                                <span>Tạo kèo</span>
                              </Link>

                              <a
                                href={
                                  venue.googleMapsUrl ||
                                  `https://www.google.com/maps/dir/?api=1&destination=${venue.resolvedLat},${venue.resolvedLng}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 rounded-sm border border-slate-300 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                              >
                                <Navigation className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                                <span>Chỉ đường</span>
                              </a>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                  {filteredDirectoryVenues.length > visibleVenueCount && (
                    <div className="pt-1 flex flex-col items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setVisibleVenueCount((c) => c + 40)}
                        className="w-full rounded-sm border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors tabular-nums"
                      >
                        Xem thêm sân (đang hiển thị{" "}
                        {Math.min(
                          visibleVenueCount,
                          filteredDirectoryVenues.length,
                        ).toLocaleString("vi-VN")}{" "}
                        /{" "}
                        {filteredDirectoryVenues.length.toLocaleString("vi-VN")}{" "}
                        sân)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : sessionsQuery.isLoading ? (
            <div className="flex flex-col gap-2.5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="flex items-stretch gap-3 rounded-sm border border-slate-300 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900 animate-pulse"
                >
                  <div className="w-24 sm:w-28 h-24 rounded-sm bg-slate-200 dark:bg-slate-800 shrink-0" />
                  <div className="flex-1 flex flex-col justify-between py-1 space-y-2">
                    <div className="flex justify-between">
                      <div className="h-4 w-28 rounded-sm bg-slate-200 dark:bg-slate-800" />
                      <div className="h-4 w-16 rounded-sm bg-slate-100 dark:bg-slate-800" />
                    </div>
                    <div className="h-4 w-3/4 rounded-sm bg-slate-200 dark:bg-slate-800" />
                    <div className="h-3 w-1/2 rounded-sm bg-slate-100 dark:bg-slate-800" />
                    <div className="flex justify-between pt-1">
                      <div className="h-4 w-20 rounded-sm bg-slate-200 dark:bg-slate-800" />
                      <div className="h-4 w-12 rounded-sm bg-slate-100 dark:bg-slate-800" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : displayedSessions.length === 0 ? (
            <div className="space-y-3">
              {activeChip === "saved" ? (
                <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
                  <Bookmark className="h-7 w-7 text-slate-400 dark:text-slate-500" />
                  <h3 className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Chưa có kèo nào được lưu
                  </h3>
                  <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Nhấn biểu tượng dấu trang trên mỗi thẻ kèo để lưu lại và xem nhanh tại đây.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveChip("all")}
                    className="mt-3.5 rounded-sm bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white transition-colors"
                  >
                    Xem tất cả kèo
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
                  <Search className="h-7 w-7 text-slate-400 dark:text-slate-500" />
                  <h3 className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Hiện chưa có kèo sắp diễn ra phù hợp
                  </h3>
                  <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                    {filterByMapBounds
                      ? "Không có kèo nào trong khung bản đồ hiện tại. Hãy kéo bản đồ hoặc tắt lọc khung hình."
                      : "Bạn có thể đổi khu vực, đặt lại bộ lọc hoặc tự tạo một kèo mới để rủ thêm người chơi."}
                  </p>
                  <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                    <Link
                      href="/sessions/create"
                      className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>Tạo kèo mới</span>
                    </Link>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="rounded-sm border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      Đặt lại bộ lọc
                    </button>
                  </div>
                </div>
              )}

              {activeChip !== "saved" &&
                selectedDateKey === "" &&
                pastSessions.length > 0 && (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setShowPastSessions((v) => !v)}
                      className="w-full flex items-center justify-between rounded-sm border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
                    >
                      <span>
                        Kèo gần đây đã kết thúc ({pastSessions.length})
                      </span>
                      {showPastSessions ? (
                        <ChevronUp className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                      )}
                    </button>

                    {showPastSessions && (
                      <div
                        className={
                          viewMode === "grid"
                            ? "grid grid-cols-2 gap-2.5"
                            : "flex flex-col gap-2.5"
                        }
                      >
                        {pastSessions.map((session: any, idx: number) => {
                          const sId = String(
                            session.id ??
                              session._id ??
                              session.slug ??
                              `past-${idx}`,
                          );
                          const isSelected = selectedSessionId === sId;
                          return (
                            <div
                              key={sId}
                              onMouseEnter={() => setSelectedSessionId(sId)}
                              className={`rounded-sm transition-shadow ${
                                isSelected ? "ring-1 ring-slate-900 dark:ring-emerald-500" : ""
                              }`}
                            >
                              <MatchCard
                                session={session}
                                layout={
                                  viewMode === "grid" ? "grid" : "horizontal"
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
            </div>
          ) : viewMode === "list" ? (
            <div className="flex flex-col gap-2.5">
              {displayedSessions.map((session: any, idx: number) => {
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
                    className={`relative rounded-sm transition-shadow ${
                      isSelected ? "ring-1 ring-slate-900 dark:ring-emerald-500" : ""
                    }`}
                  >
                    {distKm !== null && (
                      <div className="mb-1 flex items-center px-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                        <span className="inline-flex items-center gap-1 rounded-sm bg-slate-100 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 px-2 py-0.5">
                          <MapPin className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                          Cách bạn {formatDistanceKm(distKm)} · ~
                          {estimateTravelMinutes(distKm)} phút đi xe
                        </span>
                      </div>
                    )}
                    <MatchCard session={session} layout="horizontal" />
                  </div>
                );
              })}

              {activeChip !== "saved" &&
                selectedDateKey === "" &&
                pastSessions.length > 0 && (
                  <div className="pt-2 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setShowPastSessions((v) => !v)}
                      className="w-full flex items-center justify-between rounded-sm border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
                    >
                      <span>
                        Kèo gần đây đã kết thúc ({pastSessions.length})
                      </span>
                      {showPastSessions ? (
                        <ChevronUp className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                      )}
                    </button>

                    {showPastSessions && (
                      <div className="flex flex-col gap-2.5">
                        {pastSessions.map((session: any, idx: number) => {
                          const sId = String(
                            session.id ??
                              session._id ??
                              session.slug ??
                              `past-list-${idx}`,
                          );
                          return (
                            <MatchCard
                              key={sId}
                              session={session}
                              layout="horizontal"
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                {displayedSessions.map((session: any, idx: number) => {
                  const sId = String(
                    session.id ??
                      session._id ??
                      session.slug ??
                      `session-${idx}`,
                  );
                  const isSelected = selectedSessionId === sId;

                  return (
                    <div
                      key={sId}
                      onMouseEnter={() => setSelectedSessionId(sId)}
                      className={`rounded-sm transition-shadow ${
                        isSelected ? "ring-1 ring-slate-900 dark:ring-emerald-500" : ""
                      }`}
                    >
                      <MatchCard session={session} layout="grid" />
                    </div>
                  );
                })}
              </div>

              {activeChip !== "saved" &&
                selectedDateKey === "" &&
                pastSessions.length > 0 && (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setShowPastSessions((v) => !v)}
                      className="w-full flex items-center justify-between rounded-sm border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
                    >
                      <span>
                        Kèo gần đây đã kết thúc ({pastSessions.length})
                      </span>
                      {showPastSessions ? (
                        <ChevronUp className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                      )}
                    </button>

                    {showPastSessions && (
                      <div className="grid grid-cols-2 gap-2.5">
                        {pastSessions.map((session: any, idx: number) => {
                          const sId = String(
                            session.id ??
                              session._id ??
                              session.slug ??
                              `past-grid-${idx}`,
                          );
                          return (
                            <MatchCard
                              key={sId}
                              session={session}
                              layout="grid"
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
            </div>
          )}
        </div>

        {/* Right Column: Sticky Interactive Map */}
        <div
          className={`lg:col-span-5 ${
            mobileView === "list" ? "hidden lg:block" : "block"
          }`}
        >
          <div className="sticky top-[4.25rem] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-slate-300/90 bg-white px-3 py-2 text-xs dark:border-slate-700/90 dark:bg-slate-900">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                <MapPin className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>
                  {mapMode === "venues"
                    ? `Bản đồ sân (${mapVenues.length.toLocaleString("vi-VN")})`
                    : `Bản đồ kèo (${mapVenues.length.toLocaleString("vi-VN")})`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setFilterByMapBounds((prev) => !prev)}
                title="Tự động lọc danh sách theo vùng bản đồ đang xem"
                className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-[11px] font-semibold transition-colors ${
                  filterByMapBounds
                    ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                <Compass className="h-3 w-3" />
                <span>Lọc theo khung hình</span>
              </button>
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
              className="h-[calc(100vh-9.5rem)] min-h-[440px] w-full rounded-sm"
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
