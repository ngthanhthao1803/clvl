import Link from "next/link";
import {
  Clock3,
  MapPin,
  Ruler,
  Star,
  Navigation,
  PlusCircle,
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
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs hover:border-teal-300 transition">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 border border-teal-200/80 px-2 py-0.5 text-[10.5px] font-bold text-teal-800 mb-1">
            🏟️ Sân Cầu Lông
          </span>
          <h3 className="text-lg font-extrabold text-slate-900">{venue.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-teal-600 shrink-0" />
            <span>{venue.address || `${venue.district}, ${venue.city}`}</span>
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200/80 shrink-0">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          {venue.rating?.toFixed(1) ?? "4.6"}
        </span>
      </div>

      <div className="mt-4 grid gap-2.5 text-xs text-slate-600 sm:grid-cols-3">
        <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 font-medium">
          <MapPin className="h-4 w-4 text-teal-700 shrink-0" />
          <span className="truncate">
            {venue.district}, {venue.city}
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 font-medium">
          <Ruler className="h-4 w-4 text-teal-700 shrink-0" />
          <span>{venue.courtCount || 4} sân thảm</span>
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 font-medium">
          <Clock3 className="h-4 w-4 text-teal-700 shrink-0" />
          <span>
            {venue.openingHours?.open || "06:00"} -{" "}
            {venue.openingHours?.close || "22:30"}
          </span>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          <span className="text-slate-400">Giá thuê tham khảo: </span>
          <span className="font-bold text-teal-700">
            {venue.priceRange?.min?.toLocaleString("vi-VN") ?? "70.000"} -{" "}
            {venue.priceRange?.max?.toLocaleString("vi-VN") ?? "130.000"}đ/giờ
          </span>
          {venue.phone && (
            <span className="ml-3 inline-flex items-center gap-1 text-slate-500">
              <Phone className="h-3 w-3" />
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 px-3 py-1.5 text-xs font-bold text-white transition active:scale-95"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Tạo kèo tại sân</span>
          </Link>

          <a
            href={navUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-bold text-white transition active:scale-95"
          >
            <Navigation className="h-3.5 w-3.5 text-emerald-400" />
            <span>Chỉ đường</span>
          </a>
        </div>
      </div>
    </article>
  );
}
