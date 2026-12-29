"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Copy,
  Flag,
  Locate,
  MapPin,
  Navigation,
  PlusCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import { VenueCard } from "@/components/cards/VenueCard";
import { MatchCard } from "@/components/cards/MatchCard";
import { MapWrapper } from "@/components/map/MapWrapper";
import {
  resolveLocationCoords,
  getDistanceKm,
  formatDistanceKm,
  estimateTravelMinutes,
} from "@/lib/vietnam-locations";
import { toast } from "@/stores/toast-store";

export default function VenuePage() {
  const params = useParams<{ id: string }>();
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);

  const venueQuery = useQuery({
    queryKey: ["venue", params.id],
    queryFn: async () => {
      const response = await api.get(`/venues/${params.id}`);
      return response.data.data.venue;
    },
  });

  const venue = venueQuery.data;

  const venueSessionsQuery = useQuery({
    queryKey: ["venue-sessions", venue?.name],
    queryFn: async () => {
      const response = await api.get("/sessions", {
        params: { search: venue?.name, status: "open" },
      });
      return response.data?.data?.sessions || [];
    },
    enabled: Boolean(venue?.name),
  });

  if (venueQuery.isLoading) {
    return (
      <div className="min-h-[45vh] flex flex-col items-center justify-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-teal-500 border-t-transparent" />
        <p className="text-xs font-semibold text-slate-500">
          Đang tải thông tin và bản đồ sân cầu lông...
        </p>
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center space-y-3">
        <span className="text-4xl">🏟️</span>
        <h2 className="text-lg font-extrabold text-slate-900">
          Không tìm thấy sân cầu lông
        </h2>
        <p className="text-xs text-slate-500">
          Sân cầu lông này có thể đã ngừng hoạt động hoặc đường dẫn không chính
          xác.
        </p>
        <Link
          href="/?tab=map"
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại Bản đồ Sân</span>
        </Link>
      </div>
    );
  }

  const venueId = String(venue.id ?? venue._id ?? params.id);
  const [lat, lng] =
    venue.latitude && venue.longitude
      ? [Number(venue.latitude), Number(venue.longitude)]
      : resolveLocationCoords(venue.district, venue.city, venue.name);

  const distKm = userCoords
    ? getDistanceKm(userCoords[0], userCoords[1], lat, lng)
    : null;

  const handleMeasureDistance = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Trình duyệt không hỗ trợ định vị GPS");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setUserCoords([pos.coords.latitude, pos.coords.longitude]);
        toast.success("Đã tính khoảng cách từ vị trí của bạn đến sân!");
      },
      () => {
        setLocating(false);
        toast.info("Không thể lấy vị trí GPS hiện tại");
      },
      { enableHighAccuracy: true, timeout: 7000 },
    );
  };

  const sessionsAtVenue = (venueSessionsQuery.data ?? []) as any[];

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-20 animate-fadeUp">
      {/* Header Breadcrumb */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/?tab=map"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-teal-700 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại Bản đồ Sân</span>
        </Link>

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
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition active:scale-95"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Mở kèo tại sân này</span>
        </Link>
      </div>

      {/* Main Venue Card */}
      <VenueCard venue={venue} />

      {/* Interactive Map Section */}
      <section className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-teal-600" />
              <span>Vị Trí Sân Trên Bản Đồ</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {venue.address || `${venue.district}, ${venue.city}`}
            </p>
            {distKm !== null && (
              <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-sky-50 border border-sky-200/80 px-2.5 py-1 text-[11px] font-bold text-sky-800">
                <Locate className="h-3.5 w-3.5 text-sky-600" />
                <span>
                  Cách bạn {formatDistanceKm(distKm)} · Khoảng{" "}
                  {estimateTravelMinutes(distKm)} phút đi xe máy
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!userCoords && (
              <button
                type="button"
                onClick={handleMeasureDistance}
                disabled={locating}
                className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-xs font-bold text-sky-800 transition"
              >
                <Locate
                  className={`h-3.5 w-3.5 text-sky-600 ${
                    locating ? "animate-spin" : ""
                  }`}
                />
                <span>{locating ? "Đang đo..." : "Đo khoảng cách"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(
                  venue.address || `${venue.name}, ${venue.district}`,
                );
                toast.success("Đã sao chép địa chỉ sân!");
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition"
            >
              <Copy className="h-3.5 w-3.5 text-slate-500" />
              <span>Chép địa chỉ</span>
            </button>

            <a
              href={
                venue.googleMapsUrl ||
                `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl bg-slate-900 hover:bg-teal-700 px-3 py-1.5 text-xs font-bold text-white transition"
            >
              <Navigation className="h-3.5 w-3.5 text-emerald-400" />
              <span>Google Maps</span>
            </a>
          </div>
        </div>

        <MapWrapper
          venues={[
            {
              id: venueId,
              venueId,
              name: venue.name,
              address: venue.address,
              district: venue.district,
              city: venue.city,
              latitude: lat,
              longitude: lng,
              courtCount: venue.courtCount || 4,
              rating: venue.rating || 4.6,
              phone: venue.phone,
              googleMapsUrl: venue.googleMapsUrl,
              itemType: "venue",
            },
          ]}
          selectedId={venueId}
          center={[lat, lng]}
          zoom={15}
          showPreviewCard={false}
          externalUserLocation={userCoords}
          onUserLocationChange={(coords) => setUserCoords(coords)}
          className="h-[340px] w-full rounded-2xl"
        />
      </section>

      {/* Open Sessions at this Venue */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
            Kèo Đang Mở Tại Sân Này ({sessionsAtVenue.length})
          </h2>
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
            className="text-xs font-bold text-teal-700 hover:underline"
          >
            + Tạo kèo mới tại sân
          </Link>
        </div>

        {sessionsAtVenue.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <p className="text-xs text-slate-500">
              Hiện chưa có kèo nào đang mở tại {venue.name}. Hãy là người đầu
              tiên mở kèo giao lưu tại sân này!
            </p>
          </div>
        ) : (
          <div className="grid gap-2.5">
            {sessionsAtVenue.map((s: any, idx: number) => (
              <MatchCard
                key={s.id ?? s._id ?? idx}
                session={s}
                layout="horizontal"
              />
            ))}
          </div>
        )}
      </section>

      {/* Venue Info Transparency & Takedown Request */}
      <section className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-slate-600">
        <p className="leading-relaxed">
          Thông tin vị trí sân được tổng hợp để phục vụ cộng đồng tra cứu địa điểm chơi cầu lông. Bạn là chủ sân muốn cập nhật hoặc gỡ bỏ thông tin?
        </p>
        <a
          href={`mailto:support@danhcaulong.com?subject=${encodeURIComponent(
            `[Yêu cầu cập nhật / gỡ thông tin sân] ${venue.name}`,
          )}&body=${encodeURIComponent(
            `Xin chào quản trị viên,\n\nTôi là đại diện của sân "${venue.name}" (Mã: ${venueId}).\nNội dung yêu cầu (chỉnh sửa / gỡ bỏ): ...\n`,
          )}`}
          className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-[11.5px] font-bold text-slate-700 hover:bg-slate-100 transition"
        >
          <Flag className="h-3.5 w-3.5 text-amber-600" />
          <span>Báo sai thông tin / Yêu cầu gỡ bỏ</span>
        </a>
      </section>
    </div>
  );
}
