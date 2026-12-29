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
  Sparkles,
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

type TileStyleKey = "voyager" | "osm" | "satellite" | "dark";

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
  voyager: {
    label: "Bản đồ Sáng (Hiện đại)",
    shortLabel: "Sáng",
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
    subdomains: ["a", "b", "c", "d"],
    maxZoom: 20,
  },
  osm: {
    label: "Bản đồ Chi tiết đường/hẻm",
    shortLabel: "Chi tiết",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    subdomains: ["a", "b", "c"],
    maxZoom: 19,
  },
  satellite: {
    label: "Ảnh Vệ tinh thực tế",
    shortLabel: "Vệ tinh",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
    maxZoom: 19,
  },
  dark: {
    label: "Bản đồ Tối (Ban đêm)",
    shortLabel: "Tối",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
    subdomains: ["a", "b", "c", "d"],
    maxZoom: 20,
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

  let priceText = "🏸";
  if (isVenueOnly) {
    priceText = item.courtCount ? `${item.courtCount} sân` : "Sân";
  } else if (item.hasGenderPricing && item.priceFemale !== undefined) {
    const mPrice = item.price ? `${Math.round(item.price / 1000)}k` : "0k";
    const fPrice =
      item.priceFemale > 0 ? `${Math.round(item.priceFemale / 1000)}k` : "Free";
    priceText = `${mPrice}/${fPrice}`;
  } else if (item.price !== undefined) {
    priceText =
      item.price === 0 ? "Chia sân" : `${Math.round(item.price / 1000)}k`;
  }

  const slotsLeft = item.slotsLeft;
  const isFull = slotsLeft !== undefined && slotsLeft <= 0;
  const isAlmostFull = slotsLeft !== undefined && slotsLeft > 0 && slotsLeft <= 2;

  const statusDot = isVenueOnly
    ? `<span class="h-1.5 w-1.5 rounded-full bg-teal-400 shrink-0"></span>`
    : isFull
      ? `<span class="h-1.5 w-1.5 rounded-full bg-rose-400 shrink-0" title="Đã đủ người"></span>`
      : isAlmostFull
        ? `<span class="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse shrink-0" title="Sắp đầy"></span>`
        : `<span class="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" title="Còn chỗ"></span>`;

  const bgClasses = isSelected
    ? "bg-emerald-600 border-white text-white ring-4 ring-emerald-400/50 shadow-xl shadow-emerald-600/40"
    : isVenueOnly
      ? "bg-teal-900 border-white/95 text-white hover:bg-teal-700"
      : isFull
        ? "bg-slate-600 border-white/85 text-slate-200 hover:bg-slate-700"
        : "bg-slate-900 border-white/95 text-white hover:bg-emerald-700";

  const tipClasses = isSelected
    ? "bg-emerald-600"
    : isVenueOnly
      ? "bg-teal-900"
      : isFull
        ? "bg-slate-600"
        : "bg-slate-900";

  const multiBadge =
    item.coLocatedCount > 1 && item.coLocatedIndex === 1
      ? `<span class=" -mr-1 ml-0.5 rounded-full bg-amber-400 px-1 py-0 text-[9px] font-black text-slate-950 shadow-xs" title="${item.coLocatedCount} kèo tại khu vực này">${item.coLocatedCount}</span>`
      : "";

  const iconHtml = `
    <div class="group cursor-pointer transition-transform duration-200 transform -translate-x-1/2 -translate-y-full ${
      isSelected ? "scale-110 z-50" : "hover:scale-105 z-10"
    }">
      <div class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full shadow-md border-2 font-bold text-[11px] whitespace-nowrap ${bgClasses}">
        <span class="text-xs leading-none">${isVenueOnly ? "🏟️" : "🏸"}</span>
        <span class="tracking-tight leading-none">${priceText}</span>
        ${statusDot}
        ${multiBadge}
      </div>
      <div class="w-2 h-2 rotate-45 mx-auto -mt-1 ${tipClasses}"></div>
    </div>
  `;

  return L.divIcon({
    className: "custom-venue-pin",
    html: iconHtml,
    iconSize: [76, 34],
    iconAnchor: [38, 34],
    popupAnchor: [0, -34],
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
      ? `<span class="inline-flex items-center gap-0.5 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 border border-sky-200/70">📍 ${formatDistanceKm(
          distKm,
        )} (~${estimateTravelMinutes(distKm)}p)</span>`
      : "";

  const formattedTime = formatShortTime(venue.datetime);

  return `
    <div class="p-1 min-w-[230px] max-w-[270px] font-sans">
      <div class="flex items-center justify-between gap-1 border-b border-slate-100 pb-1.5 mb-1.5">
        <span class="text-[10px] font-extrabold uppercase tracking-wider ${
          isVenueOnly ? "text-teal-700" : "text-emerald-600"
        }">
          ${isVenueOnly ? "🏟️ Sân Cầu Lông" : "🏸 Kèo Cầu Lông"}
        </span>
        <div class="flex items-center gap-1">
          ${distBadge}
          <span class="text-[10px] font-semibold text-slate-500">${
            venue.district || ""
          }</span>
        </div>
      </div>

      <h4 class="font-bold text-slate-900 text-xs sm:text-sm leading-snug">${
        venue.name
      }</h4>

      ${
        venue.address
          ? `<p class="text-[11px] text-slate-500 mt-0.5 line-clamp-2">${venue.address}</p>`
          : ""
      }

      ${
        venue.sessionTitle
          ? `<div class="mt-2 p-2 bg-emerald-50/90 rounded-xl border border-emerald-200/80 text-xs text-emerald-950">
              <div class="font-bold line-clamp-1">🏸 ${venue.sessionTitle}</div>
              <div class="flex items-center justify-between text-[10.5px] text-emerald-800 mt-1 font-medium">
                <span>⏰ ${formattedTime || "Sắp diễn ra"}</span>
                ${
                  venue.slotsLeft !== undefined
                    ? `<span class="font-bold ${
                        venue.slotsLeft > 0 ? "text-emerald-700" : "text-rose-600"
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
            ? `<div class="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                ${
                  venue.courtCount
                    ? `<span class="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">🏸 ${venue.courtCount} sân</span>`
                    : ""
                }
                ${
                  venue.rating
                    ? `<span class="rounded-md bg-amber-50 px-2 py-0.5 font-bold text-amber-700 border border-amber-200/60">⭐ ${Number(
                        venue.rating,
                      ).toFixed(1)}</span>`
                    : ""
                }
                ${
                  venue.phone
                    ? `<span class="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">📞 ${venue.phone}</span>`
                    : ""
                }
              </div>`
            : ""
      }

      <div class="mt-2.5 flex items-center gap-1.5 pt-1.5 border-t border-slate-100">
        ${
          venue.sessionId
            ? `<a href="/sessions/${venue.sessionId}" class="flex-1 text-center py-1.5 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold transition shadow-xs">Xem chi tiết kèo</a>`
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
                }" class="flex-1 text-center py-1.5 px-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-[11px] font-bold transition shadow-xs">+ Tạo kèo tại sân</a>`
              : ""
        }
        <a href="${navUrl}" target="_blank" rel="noopener noreferrer" class="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 transition" title="Mở Google Maps chỉ đường">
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
  className = "h-[450px] w-full rounded-3xl",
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
  const userMarkerRef = useRef<L.Marker | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const pickerMarkerRef = useRef<L.Marker | null>(null);
  const prevFingerprintRef = useRef<string>("");

  const [locating, setLocating] = useState(false);
  const [internalUserLocation, setInternalUserLocation] = useState<
    [number, number] | null
  >(null);
  const [tileStyle, setTileStyle] = useState<TileStyleKey>("voyager");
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
          ? `<div style="transform:translate(-50%,-50%);white-space:nowrap;text-align:center;background:rgba(241,245,249,0.92);border:1px solid rgba(14,116,144,0.35);border-radius:10px;padding:3px 8px;box-shadow:0 2px 6px rgba(15,23,42,0.12);">
              <div style="font-size:10.5px;font-weight:800;color:#0f172a;letter-spacing:0.01em;line-height:1.2;">🇻🇳 ${item.title}</div>
              <div style="font-size:9px;font-weight:700;color:#0e7490;line-height:1.15;">${item.subtitle ?? ""}</div>
            </div>`
          : `<div style="transform:translate(-50%,-50%);white-space:nowrap;text-align:center;background:rgba(224,242,254,0.82);border-radius:8px;padding:2px 8px;">
              <span style="font-size:10px;font-weight:800;letter-spacing:0.18em;color:#0369a1;font-style:italic;">${item.title}</span>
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

    const emitBounds = () => {
      if (!onBoundsChangeRef.current) return;
      const b = map.getBounds();
      onBoundsChangeRef.current({
        north: b.getNorth(),
        south: b.getSouth(),
        east: b.getEast(),
        west: b.getWest(),
      });
    };

    map.on("moveend", emitBounds);
    map.on("zoomend", emitBounds);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markersRef.current.clear();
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
        map.fitBounds(bounds, { padding: [44, 44], maxZoom: 15, animate: true });
      } catch {}
    } else if (latLngs.length === 1) {
      map.setView(latLngs[0], 14, { animate: true });
    }
  }, [processedVenues, userLocation]);

  // 4. Sync Venue Markers when `processedVenues` or `userLocation` changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Remove old markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    if (processedVenues.length === 0) return;

    processedVenues.forEach((venue) => {
      const isSelected =
        Boolean(selectedId) &&
        (selectedId === venue.key ||
          selectedId === venue.id ||
          selectedId === venue.sessionId);

      const customIcon = buildMarkerIcon(venue, isSelected);
      const marker = L.marker([venue.displayLat, venue.displayLng], {
        icon: customIcon,
        zIndexOffset: isSelected ? 1000 : 0,
      }).addTo(map);

      marker.bindPopup(buildPopupHtml(venue, userLocation), {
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
    });

    // Only auto-fit bounds when the set of venues genuinely changed (not on every hover!)
    const fingerprint = processedVenues
      .map((v) => `${v.key}:${v.displayLat.toFixed(4)},${v.displayLng.toFixed(4)}`)
      .join("|");

    if (fingerprint !== prevFingerprintRef.current) {
      prevFingerprintRef.current = fingerprint;
      if (!selectedId) {
        if (processedVenues.length > 1) {
          try {
            const bounds = L.latLngBounds(
              processedVenues.map((v) => [v.displayLat, v.displayLng]),
            );
            map.fitBounds(bounds, { padding: [44, 44], maxZoom: 15 });
          } catch {}
        } else if (processedVenues.length === 1) {
          map.setView(
            [processedVenues[0].displayLat, processedVenues[0].displayLng],
            zoom || 14,
          );
        }
      }
    }
  }, [processedVenues, userLocation]);

  // 5. Smoothly Update Selected Marker Style & Pan Without Recreating All Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    processedVenues.forEach((venue) => {
      const marker = markersRef.current.get(venue.key);
      if (!marker) return;

      const isSelected =
        Boolean(selectedId) &&
        (selectedId === venue.key ||
          selectedId === venue.id ||
          selectedId === venue.sessionId);

      marker.setIcon(buildMarkerIcon(venue, isSelected));
      marker.setZIndexOffset(isSelected ? 1000 : 0);

      if (isSelected) {
        const targetLatLng = L.latLng(venue.displayLat, venue.displayLng);
        // Pan smoothly if marker is near edges or outside current map bounds
        const currentBounds = map.getBounds().pad(-0.15);
        if (!currentBounds.contains(targetLatLng)) {
          map.panTo(targetLatLng, { animate: true, duration: 0.4 });
        }
      }
    });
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
        '<div class="font-sans text-xs font-bold text-sky-900 p-1">📍 Vị trí hiện tại của bạn</div>',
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
          <div class="rounded-full bg-rose-600 border-2 border-white px-2.5 py-1 text-[11px] font-black text-white shadow-xl flex items-center gap-1 whitespace-nowrap">
            <span>📍</span>
            <span>Vị trí sân</span>
          </div>
          <div class="w-2.5 h-2.5 bg-rose-600 rotate-45 -mt-1"></div>
        </div>
      `,
      iconSize: [90, 36],
      iconAnchor: [45, 36],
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
        className={`relative isolate overflow-hidden border border-slate-200/90 bg-slate-100 shadow-sm transition-all ${
          isFullscreen
            ? "fixed inset-2 sm:inset-4 z-[999] !h-auto !w-auto rounded-3xl shadow-2xl border-emerald-400/60"
            : `z-0 ${className}`
        }`}
      >
        {/* Leaflet Target Div */}
        <div ref={mapContainerRef} className="h-full w-full" />

        {/* Top-Right Controls Cluster: Layer Style Switcher + Fit Bounds + Fullscreen */}
        <div className="absolute top-3 right-3 z-[420] flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            {/* Fit All Markers Button */}
            {showFitBoundsBtn && processedVenues.length > 1 && (
              <button
                type="button"
                onClick={fitAllMarkers}
                title="Thu phóng vừa tất cả các sân trên bản đồ"
                className="flex items-center gap-1 rounded-xl bg-white/95 backdrop-blur-md px-2.5 py-1.5 text-[11px] font-bold text-slate-700 shadow-md border border-slate-200/90 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300 transition active:scale-95"
              >
                <ScanSearch className="h-3.5 w-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Xem tất cả</span>
              </button>
            )}

            {/* Map Style Switcher Button */}
            {showStyleSwitcher && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsStyleMenuOpen((prev) => !prev)}
                  title="Đổi giao diện bản đồ (Sáng / Chi tiết / Vệ tinh / Tối)"
                  className="flex items-center gap-1 rounded-xl bg-white/95 backdrop-blur-md px-2.5 py-1.5 text-[11px] font-bold text-slate-700 shadow-md border border-slate-200/90 hover:bg-slate-50 transition active:scale-95"
                >
                  <Layers className="h-3.5 w-3.5 text-teal-600" />
                  <span>{TILE_STYLES[tileStyle].shortLabel}</span>
                </button>

                {isStyleMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-48 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-md p-1.5 shadow-xl z-[460]">
                    <div className="px-2 py-1 text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400">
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
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                            active
                              ? "bg-emerald-50 text-emerald-800 font-bold"
                              : "text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <span>{TILE_STYLES[key].label}</span>
                          {active && (
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Fullscreen Toggle Button */}
            {showFullscreenBtn && (
              <button
                type="button"
                onClick={() => setIsFullscreen((prev) => !prev)}
                title={
                  isFullscreen ? "Thu nhỏ bản đồ (Esc)" : "Phóng to toàn màn hình"
                }
                className="flex items-center justify-center rounded-xl bg-white/95 backdrop-blur-md p-1.5 text-slate-700 shadow-md border border-slate-200/90 hover:bg-slate-50 hover:text-emerald-700 transition active:scale-95"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4 text-rose-600" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {/* Picker Mode Hint Pill */}
          {pickerMode && (
            <div className="rounded-xl bg-slate-900/90 backdrop-blur-md px-3 py-1.5 text-[11px] font-semibold text-white shadow-md border border-white/15">
              👆 Chạm vào bản đồ hoặc kéo ghim đỏ để đặt vị trí sân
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
            className={`absolute right-3 z-[420] flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur-md px-3.5 py-2 text-xs font-bold text-slate-800 shadow-lg border border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 transition active:scale-95 ${
              showPreviewCard && activeVenue ? "bottom-36 sm:bottom-32" : "bottom-3.5"
            }`}
          >
            <Locate
              className={`h-4 w-4 ${
                locating
                  ? "animate-spin text-sky-600"
                  : userLocation
                    ? "text-sky-600"
                    : "text-emerald-600"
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

        {/* Interactive Bottom Preview Card Overlay (When a marker is selected) */}
        {showPreviewCard && activeVenue && (
          <div className="absolute inset-x-2.5 bottom-2.5 z-[440] mx-auto max-w-md rounded-2xl border border-slate-200/95 bg-white/95 backdrop-blur-md p-3 shadow-2xl animate-fadeUp">
            {/* Header Row: Navigation Counter + Type + Close */}
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
              <div className="flex items-center gap-1.5">
                {processedVenues.length > 1 && (
                  <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => handleCycleVenue(-1)}
                      className="rounded p-0.5 text-slate-600 hover:bg-white hover:text-emerald-700"
                      title="Sân trước"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-1.5 text-[10px] font-extrabold text-slate-700">
                      {selectedIndex + 1}/{processedVenues.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCycleVenue(1)}
                      className="rounded p-0.5 text-slate-600 hover:bg-white hover:text-emerald-700"
                      title="Sân tiếp theo"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700">
                  {activeVenue.itemType === "venue" && !activeVenue.sessionId
                    ? "🏟️ Điểm Sân Cầu Lông"
                    : "🏸 Kèo Đang Mở"}
                </span>

                {activeDistanceKm !== null && (
                  <span className="rounded-full bg-sky-50 border border-sky-200/80 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                    📍 {formatDistanceKm(activeDistanceKm)} · ~
                    {estimateTravelMinutes(activeDistanceKm)}p
                  </span>
                )}
              </div>

              {onSelectVenue && (
                <button
                  type="button"
                  onClick={() => onSelectVenue("")}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                  title="Đóng thẻ xem nhanh"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Body Content */}
            <div className="mt-2 flex items-start justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <h4 className="truncate text-xs sm:text-sm font-extrabold text-slate-900">
                  {activeVenue.name}
                </h4>
                <p className="flex items-center gap-1 text-[11px] text-slate-500 truncate mt-0.5">
                  <MapPin className="h-3 w-3 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    {activeVenue.address ||
                      `${activeVenue.district || ""}, ${
                        activeVenue.city || "TP.HCM"
                      }`}
                  </span>
                </p>

                {activeVenue.sessionTitle ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                    <span className="font-bold text-emerald-800 truncate max-w-[200px]">
                      {activeVenue.sessionTitle}
                    </span>
                    {activeVenue.datetime && (
                      <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                        <Clock className="h-3 w-3 text-emerald-600" />
                        {formatShortTime(activeVenue.datetime)}
                      </span>
                    )}
                    {activeVenue.slotsLeft !== undefined && (
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          activeVenue.slotsLeft > 0
                            ? "text-emerald-600"
                            : "text-rose-600"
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
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    {activeVenue.courtCount && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                        🏸 {activeVenue.courtCount} sân thảm
                      </span>
                    )}
                    {activeVenue.rating && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 font-bold text-amber-700 border border-amber-200/60">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {Number(activeVenue.rating).toFixed(1)}
                      </span>
                    )}
                    {activeVenue.phone && (
                      <span className="text-slate-500">📞 {activeVenue.phone}</span>
                    )}
                  </div>
                )}
              </div>

              {/* Price Badge */}
              {activeVenue.price !== undefined && (
                <div className="shrink-0 text-right">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 text-xs font-black text-emerald-700">
                    {activeVenue.price > 0
                      ? `${activeVenue.price.toLocaleString("vi-VN")}đ`
                      : "Chia sân"}
                  </div>
                  <span className="text-[9.5px] text-slate-400 font-medium">
                    / người
                  </span>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="mt-2.5 flex items-center gap-2 pt-2 border-t border-slate-100">
              {activeVenue.sessionId ? (
                <Link
                  href={`/sessions/${activeVenue.sessionId}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-1.5 px-3 text-xs font-bold text-white shadow-xs transition active:scale-95"
                >
                  <span>Xem Chi Tiết Kèo</span>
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
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 py-1.5 px-3 text-xs font-bold text-white shadow-xs transition active:scale-95"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Tạo Kèo Tại Sân Này</span>
                </Link>
              )}

              {activeVenue.venueId && (
                <Link
                  href={`/venues/${activeVenue.venueId}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-1.5 px-2.5 text-xs font-semibold text-slate-700 transition"
                >
                  <span>Chi tiết sân</span>
                </Link>
              )}

              <a
                href={
                  activeVenue.googleMapsUrl ||
                  `https://www.google.com/maps/dir/?api=1&destination=${activeVenue.rawLat},${activeVenue.rawLng}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 hover:bg-slate-800 py-1.5 px-3 text-xs font-bold text-white transition active:scale-95"
                title="Chỉ đường qua Google Maps"
              >
                <Navigation className="h-3 w-3 text-emerald-400" />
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
