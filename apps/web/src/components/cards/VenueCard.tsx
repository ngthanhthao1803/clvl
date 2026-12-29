import Link from "next/link";
import {
  Building2,
  Clock3,
  MapPin,
  Ruler,
  Star,
  Navigation,
  Plus,
  Phone,
} from "lucide-react";
import { resolveLocationCoords } from "@/lib/vietnam-locations";

type VenueCardProps = {
  venue: {
    id?: string;
    _id?: string;
    name: string;
    address: string;
    district: string;
    city: string;
    courtCount: number;
    rating?: number;
    phone?: string;
    latitude?: number;
    longitude?: number;
    googleMapsUrl?: string;
    openingHours?: { open: string; close: string };
    priceRange?: { min: number; max: number };
  };
};

export function VenueCard({ venue }: VenueCardProps) {
  const venueId = venue.id ?? venue._id ?? "";
  const [lat, lng] =
    venue.latitude && venue.longitude
      ? [Number(venue.latitude), Number(venue.longitude)]
      : resolveLocationCoords(venue.district, venue.city, venue.name);

  const navUrl =
    venue.googleMapsUrl ||
    `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <article className="rounded-sm border border-slate-300/90 bg-white p-5 dark:border-slate-700/90 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1 rounded-sm bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 mb-1.5">
            <Building2 className="h-3 w-3 text-slate-500 dark:text-slate-400" />
            <span>Sân cầu lông</span>
          </span>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            {venue.name}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <span>{venue.address || `${venue.district}, ${venue.city}`}</span>
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-sm bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 shrink-0 tabular-nums">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          {venue.rating?.toFixed(1) ?? "4.6"}
        </span>
      </div>

      <div className="mt-4 grid gap-2 text-xs text-slate-700 dark:text-slate-300 sm:grid-cols-3">
        <div className="flex items-center gap-2 rounded-sm border border-slate-200 bg-slate-50 px-3 py-2 font-medium dark:border-slate-700 dark:bg-slate-800/70">
          <MapPin className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          <span className="truncate">
            {venue.district}, {venue.city}
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-sm border border-slate-200 bg-slate-50 px-3 py-2 font-medium dark:border-slate-700 dark:bg-slate-800/70">
          <Ruler className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          <span>{venue.courtCount || 4} sân thảm</span>
        </div>
        <div className="flex items-center gap-2 rounded-sm border border-slate-200 bg-slate-50 px-3 py-2 font-medium dark:border-slate-700 dark:bg-slate-800/70 tabular-nums">
          <Clock3 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          <span>
            {venue.openingHours?.open || "06:00"} –{" "}
            {venue.openingHours?.close || "22:30"}
          </span>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
          <span className="text-slate-500 dark:text-slate-400">Giá tham khảo: </span>
          <span className="font-bold text-emerald-700 dark:text-emerald-400">
            {venue.priceRange?.min?.toLocaleString("vi-VN") ?? "70.000"} –{" "}
            {venue.priceRange?.max?.toLocaleString("vi-VN") ?? "130.000"}đ/giờ
          </span>
          {venue.phone && (
            <span className="ml-3 inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
              <Phone className="h-3 w-3 text-slate-400 dark:text-slate-500" />
              {venue.phone}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/sessions/create?venueId=${encodeURIComponent(
              venueId,
            )}&venueName=${encodeURIComponent(
              venue.name,
            )}&district=${encodeURIComponent(
              venue.district || "",
            )}&city=${encodeURIComponent(
              venue.city || "Hồ Chí Minh",
            )}&lat=${lat}&lng=${lng}`}
            className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tạo kèo tại sân</span>
          </Link>

          <a
            href={navUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-sm bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white px-3 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>Chỉ đường</span>
          </a>
        </div>
      </div>
    </article>
  );
}
