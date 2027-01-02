"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import Link from "next/link";
import L from "leaflet";
import {
  Locate,
  Navigation,
  ExternalLink,
  Maximize2,
  Minimize2,
  Layers,
  ScanSearch,
  ChevronLeft,
  ChevronRight,
  X,
  Clock,
  Users,
  MapPin,
  PlusCircle,
  Star,
} from "lucide-react";
import {
  getDistanceKm,
  formatDistanceKm,
  estimateTravelMinutes,
} from "@/lib/vietnam-locations";

export type MapVenueItem = {
  id: string;
  name: string;
  address?: string;
  district?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  price?: number;
  hasGenderPricing?: boolean;
  priceFemale?: number;
  sessionTitle?: string;
  sessionId?: string;
  venueId?: string;
  slotsLeft?: number;
  maxPlayers?: number;
  currentPlayers?: number;
  datetime?: string;
  skillRequirements?: string | string[];
  matchType?: string;
  depositRequired?: boolean;
  coverImage?: string;
  googleMapsUrl?: string;
  courtCount?: number;
  rating?: number;
  phone?: string;
  itemType?: "session" | "venue";
};

export type MapBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

type TileStyleKey = "osm" | "street" | "topo" | "satellite";

const TILE_STYLES: Record<
  TileStyleKey,
  {
    label: string;
    shortLabel: string;
    url: string;
    attribution: string;
    subdomains?: string[];
    maxZoom: number;
  }
> = {
  osm: {
    label: "Đường phố (Chi tiết VN)",
    shortLabel: "Đường phố",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  },
  street: {
    label: "Bản đồ Sáng (Esri)",
    shortLabel: "Sáng",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
    maxZoom: 19,
  },
  topo: {
    label: "Bản đồ Địa hình (Esri)",
    shortLabel: "Địa hình",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
    maxZoom: 19,
  },
  satellite: {
    label: "Ảnh Vệ tinh (Esri)",
    shortLabel: "Vệ tinh",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
    maxZoom: 19,
  },
};

export type VenueMapProps = {
  venues: MapVenueItem[];
  selectedId?: string | null;
  onSelectVenue?: (id: string) => void;
  center?: [number, number];
  zoom?: number;
  className?: string;
  interactive?: boolean;
  showUserLocationBtn?: boolean;
  showStyleSwitcher?: boolean;
  showFullscreenBtn?: boolean;
  showFitBoundsBtn?: boolean;
  showPreviewCard?: boolean;
  externalUserLocation?: [number, number] | null;
  onUserLocationChange?: (coords: [number, number]) => void;
  radiusKm?: number | null;
  onBoundsChange?: (bounds: MapBounds) => void;
  pickerMode?: boolean;
  pickedCoords?: [number, number] | null;
  onPickLocation?: (lat: number, lng: number) => void;
};

const DEFAULT_CENTER: [number, number] = [10.785, 106.675]; // Trung tâm TP. Hồ Chí Minh
const DEFAULT_ZOOM = 12;

type ProcessedVenueItem = MapVenueItem & {
  key: string;
  rawLat: number;
  rawLng: number;
  displayLat: number;
  displayLng: number;
  coLocatedCount: number;
  coLocatedIndex: number;
};

function formatShortTime(datetimeStr?: string): string {
  if (!datetimeStr) return "";
  const d = new Date(datetimeStr);
  if (Number.isNaN(d.getTime())) return datetimeStr;
  const time = d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const date = d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
  });
  return `${time} · ${date}`;
}

function buildMarkerIcon(item: ProcessedVenueItem, isSelected: boolean): L.DivIcon {
  const isVenueOnly = item.itemType === "venue" && !item.sessionId;

  let priceText = "Kèo";
  if (isVenueOnly) {
    priceText = item.courtCount ? `${item.courtCount} sân` : "Sân";
  } else if (item.hasGenderPricing && item.priceFemale !== undefined) {
    const mPrice = item.price ? `${Math.round(item.price / 1000)}k` : "0k";
    const fPrice =
      item.priceFemale > 0 ? `${Math.round(item.priceFemale / 1000)}k` : "0k";
    priceText = `${mPrice}/${fPrice}`;
  } else if (item.price !== undefined) {
    priceText =
      item.price === 0 ? "Chia sân" : `${Math.round(item.price / 1000)}k`;
  }

  const slotsLeft = item.slotsLeft;
  const isFull = slotsLeft !== undefined && slotsLeft <= 0;
  const isAlmostFull = slotsLeft !== undefined && slotsLeft > 0 && slotsLeft <= 2;

  const statusDot = isVenueOnly
    ? `<span class="h-1.5 w-1.5 rounded-full bg-teal-300 shrink-0"></span>`
    : isFull
      ? `<span class="h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" title="Đã đủ người"></span>`
      : isAlmostFull
        ? `<span class="h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" title="Sắp đầy"></span>`
        : `<span class="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" title="Còn chỗ"></span>`;

  const bgClasses = isSelected
    ? "bg-emerald-700 border-white text-white shadow-lg ring-2 ring-emerald-700/35"
    : isVenueOnly
      ? "bg-slate-800 border-white text-white hover:bg-slate-900"
      : isFull
        ? "bg-slate-500 border-white text-slate-100 hover:bg-slate-600"
        : "bg-slate-900 border-white text-white hover:bg-emerald-700";

  const tipClasses = isSelected
    ? "bg-emerald-700"
    : isVenueOnly
      ? "bg-slate-800"
      : isFull
        ? "bg-slate-500"
        : "bg-slate-900";

  const multiBadge =
    item.coLocatedCount > 1 && item.coLocatedIndex === 1
      ? `<span class="ml-0.5 rounded-[3px] bg-amber-400 px-1 py-0 text-[9px] font-bold text-slate-950" title="${item.coLocatedCount} điểm tại khu vực này">${item.coLocatedCount}</span>`
      : "";

  const iconHtml = `
    <div class="group cursor-pointer transition-transform duration-150 transform -translate-x-1/2 -translate-y-full ${
      isSelected ? "scale-105 z-50" : "hover:scale-105 z-10"
    }">
      <div class="inline-flex items-center gap-1.5 px-2 py-1 rounded-[2px] shadow-md border font-semibold text-[11px] tabular-nums whitespace-nowrap ${bgClasses}">
        ${statusDot}
        <span class="tracking-tight leading-none">${priceText}</span>
        ${multiBadge}
      </div>
      <div class="w-2 h-2 rotate-45 mx-auto -mt-1 ${tipClasses}"></div>
    </div>
  `;

  return L.divIcon({
    className: "custom-venue-pin",
    html: iconHtml,
    iconSize: [72, 32],
    iconAnchor: [36, 32],
    popupAnchor: [0, -32],
  });
}

function buildClusterIcon(count: number): L.DivIcon {
  const toneClasses =
    count >= 50
      ? "bg-emerald-700 border-white text-white shadow-md ring-2 ring-emerald-700/25 text-xs font-extrabold px-2.5 py-1.5"
      : count >= 10
        ? "bg-emerald-800 border-white text-white shadow-md text-[11px] font-bold px-2 py-1"
        : "bg-slate-800 border-white text-white shadow-md text-[11px] font-bold px-2 py-1";

  const html = `
    <div class="group cursor-pointer transition-transform duration-150 transform -translate-x-1/2 -translate-y-1/2 hover:scale-105" title="${count} sân trong khu vực này — bấm để phóng to">
      <div class="inline-flex items-center justify-center gap-1 rounded-[2px] border tabular-nums whitespace-nowrap leading-none ${toneClasses}">
        <span>${count.toLocaleString("vi-VN")}</span>
        <span class="text-[9.5px] font-semibold opacity-85">sân</span>
      </div>
    </div>
  `;

  return L.divIcon({
    className: "custom-venue-cluster",
    html,
    iconSize: [52, 28],
    iconAnchor: [26, 14],
  });
}

function buildPopupHtml(
  venue: ProcessedVenueItem,
  userLocation: [number, number] | null,
): string {
  const isVenueOnly = venue.itemType === "venue" && !venue.sessionId;
  const navUrl =
    venue.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${venue.rawLat},${venue.rawLng}`;

  const distKm = userLocation
    ? getDistanceKm(userLocation[0], userLocation[1], venue.rawLat, venue.rawLng)
    : null;
  const distBadge =
    distKm !== null
      ? `<span class="inline-flex items-center rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200">${formatDistanceKm(
          distKm,
        )} (~${estimateTravelMinutes(distKm)}p)</span>`
      : "";

  const formattedTime = formatShortTime(venue.datetime);

  return `
    <div class="p-0.5 min-w-[230px] max-w-[270px] font-sans">
      <div class="flex items-center justify-between gap-1 border-b border-slate-100 dark:border-slate-800 pb-1.5 mb-1.5">
        <span class="text-[10px] font-bold uppercase tracking-wider ${
          isVenueOnly
            ? "text-slate-700 dark:text-slate-300"
            : "text-emerald-700 dark:text-emerald-400"
        }">
          ${isVenueOnly ? "Sân cầu lông" : "Kèo đang mở"}
        </span>
        <div class="flex items-center gap-1">
          ${distBadge}
          <span class="text-[10px] font-medium text-slate-500 dark:text-slate-400">${
            venue.district || ""
          }</span>
        </div>
      </div>

      <h4 class="font-semibold text-slate-900 dark:text-slate-100 text-xs sm:text-[13px] leading-snug">${
        venue.name
      }</h4>

      ${
        venue.address
          ? `<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">${venue.address}</p>`
          : ""
      }

      ${
        venue.sessionTitle
          ? `<div class="mt-2 p-2 bg-slate-50 dark:bg-slate-800/80 rounded-[2px] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100">
              <div class="font-semibold line-clamp-1">${venue.sessionTitle}</div>
              <div class="flex items-center justify-between text-[10.5px] text-slate-600 dark:text-slate-300 mt-1 font-medium tabular-nums">
                <span>${formattedTime || "Sắp diễn ra"}</span>
                ${
                  venue.slotsLeft !== undefined
                    ? `<span class="font-semibold ${
                        venue.slotsLeft > 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }">${
                        venue.slotsLeft > 0
                          ? `Còn ${venue.slotsLeft} chỗ`
                          : "Đã đủ"
                      }</span>`
                    : ""
                }
              </div>
            </div>`
          : isVenueOnly
            ? `<div class="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                ${
                  venue.courtCount
                    ? `<span class="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-medium text-slate-700 dark:text-slate-200">${venue.courtCount} sân</span>`
                    : ""
                }
                ${
                  venue.rating
                    ? `<span class="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-medium text-slate-700 dark:text-slate-200">${Number(
                        venue.rating,
                      ).toFixed(1)} / 5</span>`
                    : ""
                }
                ${
                  venue.phone
                    ? `<span class="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-slate-600 dark:text-slate-300">${venue.phone}</span>`
                    : ""
                }
              </div>`
            : ""
      }

      <div class="mt-2.5 flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        ${
          venue.sessionId
            ? `<a href="/sessions/${venue.sessionId}" class="flex-1 text-center py-1.5 px-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-[2px] text-[11px] font-semibold transition">Xem chi tiết</a>`
            : isVenueOnly
              ? `<a href="/sessions/create?venueId=${encodeURIComponent(
                  venue.venueId || venue.id,
                )}&venueName=${encodeURIComponent(
                  venue.name,
                )}&district=${encodeURIComponent(
                  venue.district || "",
                )}&city=${encodeURIComponent(
                  venue.city || "Hồ Chí Minh",
                )}&lat=${venue.rawLat}&lng=${
                  venue.rawLng
                }" class="flex-1 text-center py-1.5 px-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-[2px] text-[11px] font-semibold transition">Tạo kèo tại sân</a>`
              : ""
        }
        <a href="${navUrl}" target="_blank" rel="noopener noreferrer" class="py-1.5 px-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-[2px] text-[11px] font-medium inline-flex items-center gap-1 transition" title="Mở Google Maps chỉ đường">
          <span>Chỉ đường</span>
          <span>↗</span>
        </a>
      </div>
    </div>
  `;
}

export function VenueMap({
  venues,
  selectedId,
  onSelectVenue,
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  className = "h-[450px] w-full rounded-sm",
  interactive = true,
  showUserLocationBtn = true,
  showStyleSwitcher = true,
  showFullscreenBtn = true,
  showFitBoundsBtn = true,
  showPreviewCard = true,
  externalUserLocation = null,
  onUserLocationChange,
  radiusKm = null,
  onBoundsChange,
  pickerMode = false,
  pickedCoords = null,
  onPickLocation,
}: VenueMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const clusterMarkersRef = useRef<L.Marker[]>([]);
  const selectedOverlayMarkerRef = useRef<L.Marker | null>(null);
  const prevSelectedKeyRef = useRef<string | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const pickerMarkerRef = useRef<L.Marker | null>(null);
  const prevFingerprintRef = useRef<string>("");
  const lastUserMoveAtRef = useRef<number>(0);

  const [locating, setLocating] = useState(false);
  const [internalUserLocation, setInternalUserLocation] = useState<
    [number, number] | null
  >(null);
  const [tileStyle, setTileStyle] = useState<TileStyleKey>("osm");
  const [isStyleMenuOpen, setIsStyleMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const userLocation = externalUserLocation || internalUserLocation;

  // Deduplicate & apply smart circular spiderfy offset for co-located markers
  const processedVenues = useMemo<ProcessedVenueItem[]>(() => {
    const valid = venues.filter(
      (v) =>
        typeof v.latitude === "number" &&
        !Number.isNaN(v.latitude) &&
        typeof v.longitude === "number" &&
        !Number.isNaN(v.longitude),
    );

    // Group by rounded coordinates (~15m precision) so overlapping pins spread out cleanly
    const groups = new Map<string, MapVenueItem[]>();
    for (const v of valid) {
      const coordKey = `${v.latitude!.toFixed(4)}_${v.longitude!.toFixed(4)}`;
      const existing = groups.get(coordKey);
      if (existing) {
        existing.push(v);
      } else {
        groups.set(coordKey, [v]);
      }
    }

    const result: ProcessedVenueItem[] = [];
    groups.forEach((group) => {
      const count = group.length;
      group.forEach((v, idx) => {
        const key = String(v.sessionId || v.id || `${v.name}-${idx}`);
        const rawLat = v.latitude!;
        const rawLng = v.longitude!;

        let displayLat = rawLat;
        let displayLng = rawLng;

        if (count > 1) {
          // Spiral / circular spiderfy offset (~40m) so co-located pins never obscure each other
          const ring = Math.floor(idx / 6) + 1;
          const itemsInRing = Math.min(6, count - (ring - 1) * 6);
          const angle =
            ((2 * Math.PI * (idx % 6)) / Math.max(1, itemsInRing)) +
            ring * 0.35;
          const offsetRadius = 0.00042 * ring;
          displayLat = Number((rawLat + Math.sin(angle) * offsetRadius).toFixed(6));
          displayLng = Number((rawLng + Math.cos(angle) * offsetRadius).toFixed(6));
        }

        result.push({
          ...v,
          key,
          rawLat,
          rawLng,
          displayLat,
          displayLng,
          coLocatedCount: count,
          coLocatedIndex: idx + 1,
        });
      });
    });

    return result;
  }, [venues]);

  // Keep a ref to latest callbacks so Leaflet event listeners don't go stale
  const onSelectVenueRef = useRef(onSelectVenue);
  onSelectVenueRef.current = onSelectVenue;

  const onBoundsChangeRef = useRef(onBoundsChange);
  onBoundsChangeRef.current = onBoundsChange;

  const onPickLocationRef = useRef(onPickLocation);
  onPickLocationRef.current = onPickLocation;

  const processedVenuesRef = useRef<ProcessedVenueItem[]>(processedVenues);
  processedVenuesRef.current = processedVenues;

  const userLocationRef = useRef<[number, number] | null>(userLocation);
  userLocationRef.current = userLocation;

  const selectedIdRef = useRef<string | null | undefined>(selectedId);
  selectedIdRef.current = selectedId;

  const venueByIdRef = useRef<Map<string, ProcessedVenueItem>>(new Map());
  useMemo(() => {
    const m = new Map<string, ProcessedVenueItem>();
    for (const v of processedVenues) {
      m.set(v.key, v);
      if (v.id) m.set(v.id, v);
      if (v.sessionId) m.set(v.sessionId, v);
    }
    venueByIdRef.current = m;
  }, [processedVenues]);

  const renderVisibleMarkersRef = useRef<() => void>(() => {});

  const renderVisibleMarkers = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();
    clusterMarkersRef.current.forEach((marker) => marker.remove());
    clusterMarkersRef.current = [];
    if (selectedOverlayMarkerRef.current) {
      selectedOverlayMarkerRef.current.remove();
      selectedOverlayMarkerRef.current = null;
    }

    const list = processedVenuesRef.current;
    if (list.length === 0) return;

    const currentUserLocation = userLocationRef.current;
    const currentSelectedId = selectedIdRef.current;
    const currentZoom = map.getZoom();
    const paddedBounds = map.getBounds().pad(0.25);

    const isSelectedItem = (v: ProcessedVenueItem) =>
      Boolean(currentSelectedId) &&
      (currentSelectedId === v.key ||
        currentSelectedId === v.id ||
        currentSelectedId === v.sessionId);

    const addSingleMarker = (venue: ProcessedVenueItem, isSelected: boolean) => {
      const marker = L.marker([venue.displayLat, venue.displayLng], {
        icon: buildMarkerIcon(venue, isSelected),
        zIndexOffset: isSelected ? 1000 : 0,
      }).addTo(map);

      marker.bindPopup(buildPopupHtml(venue, currentUserLocation), {
        className: "custom-leaflet-popup",
        closeButton: true,
        autoPanPadding: [24, 24],
      });

      marker.on("click", () => {
        if (onSelectVenueRef.current) {
          onSelectVenueRef.current(venue.key);
        }
      });

      markersRef.current.set(venue.key, marker);
      if (isSelected) {
        prevSelectedKeyRef.current = venue.key;
      }
    };

    const visibleItems =
      list.length > 60
        ? list.filter(
            (v) =>
              isSelectedItem(v) ||
              paddedBounds.contains([v.displayLat, v.displayLng]),
          )
        : list;

    const shouldCluster = list.length > 40 && currentZoom < 14;

    if (!shouldCluster) {
      const capped = visibleItems.length > 350 ? visibleItems.slice(0, 350) : visibleItems;
      for (const venue of capped) {
        addSingleMarker(venue, isSelectedItem(venue));
      }
      return;
    }

    const CELL_SIZE = 56;
    const buckets = new Map<string, ProcessedVenueItem[]>();
    let selectedVenue: ProcessedVenueItem | null = null;

    for (const venue of visibleItems) {
      if (isSelectedItem(venue)) {
        selectedVenue = venue;
        continue;
      }
      const pt = map.project([venue.displayLat, venue.displayLng], currentZoom);
      const cellKey = `${Math.floor(pt.x / CELL_SIZE)}_${Math.floor(pt.y / CELL_SIZE)}`;
      const bucket = buckets.get(cellKey);
      if (bucket) {
        bucket.push(venue);
      } else {
        buckets.set(cellKey, [venue]);
      }
    }

    buckets.forEach((bucket) => {
      if (bucket.length === 1) {
        addSingleMarker(bucket[0], false);
        return;
      }

      let sumLat = 0;
      let sumLng = 0;
      let minLat = Infinity;
      let maxLat = -Infinity;
      let minLng = Infinity;
      let maxLng = -Infinity;

      for (const item of bucket) {
        sumLat += item.displayLat;
        sumLng += item.displayLng;
        if (item.displayLat < minLat) minLat = item.displayLat;
        if (item.displayLat > maxLat) maxLat = item.displayLat;
        if (item.displayLng < minLng) minLng = item.displayLng;
        if (item.displayLng > maxLng) maxLng = item.displayLng;
      }

      const avgLat = sumLat / bucket.length;
      const avgLng = sumLng / bucket.length;

      const clusterMarker = L.marker([avgLat, avgLng], {
        icon: buildClusterIcon(bucket.length),
        zIndexOffset: 200,
      }).addTo(map);

      clusterMarker.on("click", () => {
        const nextZoom = Math.min(currentZoom + 3, 15);
        const spanLat = maxLat - minLat;
        const spanLng = maxLng - minLng;
        if (spanLat < 0.0005 && spanLng < 0.0005) {
          map.setView([avgLat, avgLng], Math.min(currentZoom + 3, 16), {
            animate: true,
          });
        } else {
          map.fitBounds(
            L.latLngBounds([minLat, minLng], [maxLat, maxLng]),
            {
              padding: [56, 56],
              maxZoom: nextZoom,
              animate: true,
            },
          );
        }
      });

      clusterMarkersRef.current.push(clusterMarker);
    });

    if (selectedVenue) {
      addSingleMarker(selectedVenue, true);
    }
  }, []);

  renderVisibleMarkersRef.current = renderVisibleMarkers;

const VIETNAM_MAP_BOUNDS: [[number, number], [number, number]] = [
  [6.5, 101.2],
  [24.2, 118.2],
];

const VN_SOVEREIGNTY_LABELS: Array<{
  coords: [number, number];
  title: string;
  subtitle?: string;
  kind: "archipelago" | "sea";
}> = [
  {
    coords: [16.53, 112.02],
    title: "Quần đảo Hoàng Sa",
    subtitle: "(Việt Nam)",
    kind: "archipelago",
  },
  {
    coords: [10.72, 115.82],
    title: "Quần đảo Trường Sa",
    subtitle: "(Việt Nam)",
    kind: "archipelago",
  },
  {
    coords: [13.85, 112.9],
    title: "BIỂN ĐÔNG",
    kind: "sea",
  },
];

// 1. Initialize Leaflet Map Instance
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center,
      zoom,
      minZoom: 5,
      maxBounds: L.latLngBounds(VIETNAM_MAP_BOUNDS[0], VIETNAM_MAP_BOUNDS[1]),
      maxBoundsViscosity: 0.9,
      zoomControl: false, // We place zoom control cleanly in top-left
      dragging: interactive,
      touchZoom: interactive,
      scrollWheelZoom: false,
      doubleClickZoom: interactive,
    });

    if (interactive) {
      L.control.zoom({ position: "topleft" }).addTo(map);
    }

    const styleCfg = TILE_STYLES[tileStyle];
    const layer = L.tileLayer(styleCfg.url, {
      attribution: styleCfg.attribution,
      maxZoom: styleCfg.maxZoom,
      ...(styleCfg.subdomains ? { subdomains: styleCfg.subdomains } : {}),
    }).addTo(map);

    // Lớp nhãn chủ quyền biển đảo Việt Nam (hiển thị khi thu nhỏ zoom <= 9)
    const sovereigntyLayer = L.layerGroup();
    VN_SOVEREIGNTY_LABELS.forEach((item) => {
      const html =
        item.kind === "archipelago"
          ? `<div class="vn-sovereignty-card" style="transform:translate(-50%,-50%);white-space:nowrap;text-align:center;background:rgba(248,250,252,0.94);border:1px solid rgba(15,23,42,0.2);border-radius:4px;padding:2px 7px;box-shadow:0 1px 4px rgba(15,23,42,0.12);">
              <div class="vn-sovereignty-title" style="font-size:10px;font-weight:700;color:#0f172a;letter-spacing:0.01em;line-height:1.2;">${item.title}</div>
              <div class="vn-sovereignty-sub" style="font-size:8.5px;font-weight:600;color:#047857;line-height:1.15;">${item.subtitle ?? ""}</div>
            </div>`
          : `<div class="vn-sovereignty-sea" style="transform:translate(-50%,-50%);white-space:nowrap;text-align:center;background:rgba(241,245,249,0.85);border-radius:3px;padding:2px 7px;">
              <span class="vn-sovereignty-sea-text" style="font-size:9.5px;font-weight:700;letter-spacing:0.16em;color:#334155;">${item.title}</span>
            </div>`;

      L.marker(item.coords, {
        interactive: false,
        keyboard: false,
        zIndexOffset: 900,
        icon: L.divIcon({
          className: "vn-sovereignty-label",
          html,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
      }).addTo(sovereigntyLayer);
    });

    const syncSovereigntyVisibility = () => {
      const z = map.getZoom();
      if (z <= 9) {
        if (!map.hasLayer(sovereigntyLayer)) {
          sovereigntyLayer.addTo(map);
        }
      } else if (map.hasLayer(sovereigntyLayer)) {
        map.removeLayer(sovereigntyLayer);
      }
    };
    syncSovereigntyVisibility();
    map.on("zoomend", syncSovereigntyVisibility);

    tileLayerRef.current = layer;
    mapInstanceRef.current = map;

    // Enable scroll wheel zoom after user clicks inside the map
    map.on("click", (e: L.LeafletMouseEvent) => {
      if (interactive) {
        map.scrollWheelZoom.enable();
      }
      if (pickerMode && onPickLocationRef.current) {
        onPickLocationRef.current(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6)),
        );
      }
    });

    map.on("mouseout", () => {
      if (!isFullscreen) {
        map.scrollWheelZoom.disable();
      }
    });

    const markUserInteraction = () => {
      lastUserMoveAtRef.current = Date.now();
    };

    const handleViewportUpdate = () => {
      renderVisibleMarkersRef.current();
      if (!onBoundsChangeRef.current) return;
      const b = map.getBounds();
      onBoundsChangeRef.current({
        north: b.getNorth(),
        south: b.getSouth(),
        east: b.getEast(),
        west: b.getWest(),
      });
    };

    map.on("dragstart", markUserInteraction);
    map.on("zoomstart", markUserInteraction);
    map.on("moveend", handleViewportUpdate);
    map.on("zoomend", handleViewportUpdate);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markersRef.current.clear();
      clusterMarkersRef.current = [];
      selectedOverlayMarkerRef.current = null;
    };
  }, []);

  // 2. Switch Tile Style Dynamically
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    const styleCfg = TILE_STYLES[tileStyle];
    const layer = L.tileLayer(styleCfg.url, {
      attribution: styleCfg.attribution,
      maxZoom: styleCfg.maxZoom,
      ...(styleCfg.subdomains ? { subdomains: styleCfg.subdomains } : {}),
    }).addTo(map);

    tileLayerRef.current = layer;
  }, [tileStyle]);

  // 3. Handle Fullscreen resize invalidation & Escape key
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 120);

    if (isFullscreen) {
      map.scrollWheelZoom.enable();
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          setIsFullscreen(false);
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        clearTimeout(timer);
        window.removeEventListener("keydown", handleKeyDown);
      };
    } else {
      map.scrollWheelZoom.disable();
    }

    return () => clearTimeout(timer);
  }, [isFullscreen]);

  // Helper to fit all markers into view
  const fitAllMarkers = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const latLngs: L.LatLngExpression[] = processedVenues.map((v) => [
      v.displayLat,
      v.displayLng,
    ]);
    if (userLocation) {
      latLngs.push(userLocation);
    }

    if (latLngs.length > 1) {
      try {
        const bounds = L.latLngBounds(latLngs);
        map.fitBounds(bounds, {
          paddingTopLeft: [48, 56],
          paddingBottomRight: [48, 72],
          maxZoom: 15,
          animate: true,
        });
      } catch {}
    } else if (latLngs.length === 1) {
      map.setView(latLngs[0], 14, { animate: true });
    }
  }, [processedVenues, userLocation]);

  // 4. Sync Venue Markers when `processedVenues` or `userLocation` changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Only auto-fit bounds when the set of venues genuinely changed (not on hover or user drag!)
    const midIdx = Math.floor(processedVenues.length / 2);
    const fingerprint =
      processedVenues.length === 0
        ? ""
        : `${processedVenues.length}:${processedVenues[0].key}:${processedVenues[midIdx].key}:${processedVenues[processedVenues.length - 1].key}`;

    const isRecentUserMove = Date.now() - lastUserMoveAtRef.current < 800;

    if (fingerprint !== prevFingerprintRef.current) {
      prevFingerprintRef.current = fingerprint;
      if (!selectedIdRef.current && !isRecentUserMove) {
        if (processedVenues.length > 1) {
          try {
            const bounds = L.latLngBounds(
              processedVenues.map((v) => [v.displayLat, v.displayLng]),
            );
            map.fitBounds(bounds, {
              paddingTopLeft: [48, 56],
              paddingBottomRight: [48, 72],
              maxZoom: 15,
            });
          } catch {}
        } else if (processedVenues.length === 1) {
          map.setView(
            [processedVenues[0].displayLat, processedVenues[0].displayLng],
            zoom || 14,
          );
        }
      }
    }

    renderVisibleMarkers();
  }, [processedVenues, userLocation, renderVisibleMarkers, zoom]);

  // 5. Smoothly Update Selected Marker Style & Pan in O(1) Without Recreating All Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Reset previously highlighted marker (at most 1)
    const prevKey = prevSelectedKeyRef.current;
    if (prevKey) {
      const prevMarker = markersRef.current.get(prevKey);
      const prevVenue = venueByIdRef.current.get(prevKey);
      if (prevMarker && prevVenue) {
        prevMarker.setIcon(buildMarkerIcon(prevVenue, false));
        prevMarker.setZIndexOffset(0);
      }
      prevSelectedKeyRef.current = null;
    }

    // Remove temporary overlay marker if any
    if (selectedOverlayMarkerRef.current) {
      selectedOverlayMarkerRef.current.remove();
      selectedOverlayMarkerRef.current = null;
    }

    if (!selectedId) return;

    const targetVenue = venueByIdRef.current.get(selectedId);
    if (!targetVenue) return;

    const existingMarker = markersRef.current.get(targetVenue.key);
    if (existingMarker) {
      existingMarker.setIcon(buildMarkerIcon(targetVenue, true));
      existingMarker.setZIndexOffset(1000);
      prevSelectedKeyRef.current = targetVenue.key;
    } else {
      // Venue is currently inside a cluster or outside viewport — show highlighted pin cleanly on top
      const overlay = L.marker([targetVenue.displayLat, targetVenue.displayLng], {
        icon: buildMarkerIcon(targetVenue, true),
        zIndexOffset: 1200,
      }).addTo(map);
      overlay.bindPopup(buildPopupHtml(targetVenue, userLocationRef.current), {
        className: "custom-leaflet-popup",
        closeButton: true,
        autoPanPadding: [24, 24],
      });
      overlay.on("click", () => {
        if (onSelectVenueRef.current) {
          onSelectVenueRef.current(targetVenue.key);
        }
      });
      selectedOverlayMarkerRef.current = overlay;
    }

    const targetLatLng = L.latLng(targetVenue.displayLat, targetVenue.displayLng);
    const currentBounds = map.getBounds().pad(-0.15);
    if (!currentBounds.contains(targetLatLng)) {
      map.panTo(targetLatLng, { animate: true, duration: 0.4 });
    }
  }, [selectedId, processedVenues]);

  // 6. Sync User Location Marker & Optional GPS Radius Circle
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    if (radiusCircleRef.current) {
      radiusCircleRef.current.remove();
      radiusCircleRef.current = null;
    }

    if (!userLocation) return;

    const userIcon = L.divIcon({
      className: "custom-user-pin",
      html: `
        <div class="relative flex items-center justify-center">
          <span class="absolute h-9 w-9 rounded-full bg-sky-400 opacity-60 animate-ping"></span>
          <span class="relative flex h-4 w-4 rounded-full bg-sky-600 border-2 border-white shadow-lg"></span>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });

    const marker = L.marker(userLocation, {
      icon: userIcon,
      zIndexOffset: 900,
    })
      .addTo(map)
      .bindPopup(
        '<div class="font-sans text-xs font-semibold text-slate-900 dark:text-slate-100 p-1">Vị trí hiện tại của bạn</div>',
        { className: "custom-leaflet-popup" },
      );

    userMarkerRef.current = marker;

    if (radiusKm && radiusKm > 0) {
      const circle = L.circle(userLocation, {
        radius: radiusKm * 1000,
        color: "#0284c7",
        weight: 1.5,
        dashArray: "6 4",
        fillColor: "#38bdf8",
        fillOpacity: 0.1,
      }).addTo(map);
      radiusCircleRef.current = circle;
    }
  }, [userLocation, radiusKm]);

  // 7. Interactive Coordinate Picker Mode Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove();
      pickerMarkerRef.current = null;
    }

    if (!pickerMode || !pickedCoords) return;

    const pickerIcon = L.divIcon({
      className: "custom-picker-pin",
      html: `
        <div class="flex flex-col items-center transform -translate-x-1/2 -translate-y-full">
          <div class="rounded-[2px] bg-rose-600 border border-white px-2.5 py-1 text-[11px] font-semibold text-white shadow-md whitespace-nowrap">
            Vị trí sân
          </div>
          <div class="w-2 h-2 bg-rose-600 rotate-45 -mt-1"></div>
        </div>
      `,
      iconSize: [84, 34],
      iconAnchor: [42, 34],
    });

    const marker = L.marker(pickedCoords, {
      icon: pickerIcon,
      draggable: true,
      zIndexOffset: 1200,
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      if (onPickLocationRef.current) {
        onPickLocationRef.current(
          Number(pos.lat.toFixed(6)),
          Number(pos.lng.toFixed(6)),
        );
      }
    });

    pickerMarkerRef.current = marker;
    map.panTo(pickedCoords, { animate: true, duration: 0.4 });
  }, [pickerMode, pickedCoords]);

  // Handle Geolocation Button
  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      alert("Trình duyệt của bạn không hỗ trợ định vị GPS.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const coords: [number, number] = [
          pos.coords.latitude,
          pos.coords.longitude,
        ];
        setInternalUserLocation(coords);
        if (onUserLocationChange) {
          onUserLocationChange(coords);
        }

        const map = mapInstanceRef.current;
        if (map) {
          map.flyTo(coords, 14, { duration: 0.9 });
        }
      },
      (err) => {
        setLocating(false);
        alert("Không thể lấy vị trí của bạn: " + err.message);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  // Currently selected venue object + prev/next cycling
  const selectedIndex = useMemo(() => {
    if (!selectedId) return -1;
    return processedVenues.findIndex(
      (v) =>
        v.key === selectedId ||
        v.id === selectedId ||
        v.sessionId === selectedId,
    );
  }, [processedVenues, selectedId]);

  const activeVenue =
    selectedIndex >= 0 ? processedVenues[selectedIndex] : null;

  const handleCycleVenue = (dir: -1 | 1) => {
    if (processedVenues.length === 0 || !onSelectVenue) return;
    const nextIdx =
      selectedIndex < 0
        ? 0
        : (selectedIndex + dir + processedVenues.length) %
          processedVenues.length;
    const target = processedVenues[nextIdx];
    if (target) {
      onSelectVenue(target.key);
      const map = mapInstanceRef.current;
      if (map) {
        map.panTo([target.displayLat, target.displayLng], {
          animate: true,
          duration: 0.4,
        });
      }
    }
  };

  const activeDistanceKm =
    activeVenue && userLocation
      ? getDistanceKm(
          userLocation[0],
          userLocation[1],
          activeVenue.rawLat,
          activeVenue.rawLng,
        )
      : null;

  return (
    <>
      {/* Fullscreen Backdrop */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-[990] bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setIsFullscreen(false)}
        />
      )}

      <div
        data-map-style={tileStyle}
        className={`clvl-map-root relative isolate overflow-hidden border border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-900 transition-all ${
          isFullscreen
            ? "fixed inset-2 sm:inset-4 z-[999] !h-auto !w-auto rounded-sm shadow-2xl border-slate-400 dark:border-slate-600"
            : `z-0 ${className}`
        }`}
      >
        {/* Leaflet Target Div */}
        <div ref={mapContainerRef} className="h-full w-full" />

        {/* Top-Right Controls Cluster */}
        <div className="absolute top-2.5 right-2.5 z-[420] flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            {showFitBoundsBtn && processedVenues.length > 1 && (
              <button
                type="button"
                onClick={fitAllMarkers}
                title="Thu phóng vừa tất cả các điểm trên bản đồ"
                className="flex items-center gap-1.5 rounded-sm bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm border border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white transition"
              >
                <ScanSearch className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span className="hidden sm:inline">Xem tất cả</span>
              </button>
            )}

            {showStyleSwitcher && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsStyleMenuOpen((prev) => !prev)}
                  title="Chuyển lớp bản đồ"
                  className="flex items-center gap-1.5 rounded-sm bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm border border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white transition"
                >
                  <Layers className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{TILE_STYLES[tileStyle].shortLabel}</span>
                </button>

                {isStyleMenuOpen && (
                  <div className="absolute right-0 mt-1 w-48 rounded-sm border border-slate-300 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900 z-[460]">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Lớp bản đồ
                    </div>
                    {(Object.keys(TILE_STYLES) as TileStyleKey[]).map((key) => {
                      const active = tileStyle === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setTileStyle(key);
                            setIsStyleMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-xs font-medium transition ${
                            active
                              ? "bg-slate-900 text-white font-semibold dark:bg-slate-100 dark:text-slate-950"
                              : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                          }`}
                        >
                          <span>{TILE_STYLES[key].label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {showFullscreenBtn && (
              <button
                type="button"
                onClick={() => setIsFullscreen((prev) => !prev)}
                title={
                  isFullscreen ? "Thu nhỏ bản đồ (Esc)" : "Toàn màn hình"
                }
                className="flex items-center justify-center rounded-sm bg-white p-1.5 text-slate-700 shadow-sm border border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white transition"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5 text-slate-800 dark:text-slate-100" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>

          {pickerMode && (
            <div className="rounded-sm bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-sm border border-slate-700">
              Chạm bản đồ hoặc kéo ghim đỏ để đặt vị trí sân
            </div>
          )}
        </div>

        {/* Bottom-Right Geolocation Control Button */}
        {showUserLocationBtn && (
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            title="Định vị GPS của tôi"
            className={`absolute right-2.5 z-[420] flex items-center gap-1.5 rounded-sm bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm border border-slate-300 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 transition ${
              showPreviewCard && activeVenue ? "bottom-36 sm:bottom-32" : "bottom-3"
            }`}
          >
            <Locate
              className={`h-3.5 w-3.5 ${
                locating
                  ? "animate-spin text-emerald-700 dark:text-emerald-400"
                  : userLocation
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-slate-600 dark:text-slate-300"
              }`}
            />
            <span>
              {locating
                ? "Đang định vị..."
                : userLocation
                  ? "Vị trí của tôi"
                  : "Gần tôi"}
            </span>
          </button>
        )}

        {/* Interactive Bottom Preview Card Overlay */}
        {showPreviewCard && activeVenue && (
          <div className="absolute inset-x-2.5 bottom-2.5 z-[440] mx-auto max-w-md rounded-sm border border-slate-300 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                {processedVenues.length > 1 && (
                  <div className="inline-flex items-center rounded-sm border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => handleCycleVenue(-1)}
                      className="p-0.5 text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                      title="Điểm trước"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-1.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                      {selectedIndex + 1}/{processedVenues.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCycleVenue(1)}
                      className="p-0.5 text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                      title="Điểm tiếp theo"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {activeVenue.itemType === "venue" && !activeVenue.sessionId
                    ? "Sân cầu lông"
                    : "Kèo đang mở"}
                </span>

                {activeDistanceKm !== null && (
                  <span className="rounded-sm bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200 tabular-nums">
                    {formatDistanceKm(activeDistanceKm)} · ~
                    {estimateTravelMinutes(activeDistanceKm)}p
                  </span>
                )}
              </div>

              {onSelectVenue && (
                <button
                  type="button"
                  onClick={() => onSelectVenue("")}
                  className="rounded-sm p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
                  title="Đóng"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-2 flex items-start justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <h4 className="truncate text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                  {activeVenue.name}
                </h4>
                <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  <MapPin className="h-3 w-3 text-slate-400 dark:text-slate-500 shrink-0" />
                  <span className="truncate">
                    {activeVenue.address ||
                      `${activeVenue.district || ""}, ${
                        activeVenue.city || "TP.HCM"
                      }`}
                  </span>
                </p>

                {activeVenue.sessionTitle ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                    <span className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px]">
                      {activeVenue.sessionTitle}
                    </span>
                    {activeVenue.datetime && (
                      <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 tabular-nums">
                        <Clock className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                        {formatShortTime(activeVenue.datetime)}
                      </span>
                    )}
                    {activeVenue.slotsLeft !== undefined && (
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          activeVenue.slotsLeft > 0
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        <Users className="h-3 w-3" />
                        {activeVenue.slotsLeft > 0
                          ? `Còn ${activeVenue.slotsLeft} chỗ`
                          : "Đã đủ"}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    {activeVenue.courtCount && (
                      <span className="rounded-sm bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {activeVenue.courtCount} sân
                      </span>
                    )}
                    {activeVenue.rating && (
                      <span className="inline-flex items-center gap-0.5 rounded-sm bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {Number(activeVenue.rating).toFixed(1)}
                      </span>
                    )}
                    {activeVenue.phone && (
                      <span className="text-slate-500 dark:text-slate-400">{activeVenue.phone}</span>
                    )}
                  </div>
                )}
              </div>

              {activeVenue.price !== undefined && (
                <div className="shrink-0 text-right">
                  <div className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {activeVenue.price > 0
                      ? `${activeVenue.price.toLocaleString("vi-VN")}đ`
                      : "Chia sân"}
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">/ người</span>
                </div>
              )}
            </div>

            <div className="mt-2.5 flex items-center gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              {activeVenue.sessionId ? (
                <Link
                  href={`/sessions/${activeVenue.sessionId}`}
                  className="flex-1 inline-flex items-center justify-center rounded-sm bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 py-1.5 px-3 text-xs font-semibold text-white transition"
                >
                  Xem chi tiết
                </Link>
              ) : (
                <Link
                  href={`/sessions/create?venueId=${encodeURIComponent(
                    activeVenue.venueId || activeVenue.id,
                  )}&venueName=${encodeURIComponent(
                    activeVenue.name,
                  )}&district=${encodeURIComponent(
                    activeVenue.district || "",
                  )}&city=${encodeURIComponent(
                    activeVenue.city || "Hồ Chí Minh",
                  )}&lat=${activeVenue.rawLat}&lng=${activeVenue.rawLng}`}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-sm bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 py-1.5 px-3 text-xs font-semibold text-white transition"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Tạo kèo tại sân</span>
                </Link>
              )}

              {activeVenue.venueId && (
                <Link
                  href={`/venues/${activeVenue.venueId}`}
                  className="inline-flex items-center rounded-sm border border-slate-300 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 py-1.5 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition"
                >
                  Chi tiết sân
                </Link>
              )}

              <a
                href={
                  activeVenue.googleMapsUrl ||
                  `https://www.google.com/maps/dir/?api=1&destination=${activeVenue.rawLat},${activeVenue.rawLng}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-sm bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white py-1.5 px-2.5 text-xs font-semibold text-white transition"
                title="Chỉ đường qua Google Maps"
              >
                <Navigation className="h-3 w-3" />
                <span>Chỉ đường</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default VenueMap;
