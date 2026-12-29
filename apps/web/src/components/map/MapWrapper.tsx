"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { VenueMap, MapVenueItem, MapBounds } from "./VenueMap";

export type { MapVenueItem, MapBounds };

const DynamicVenueMap = dynamic(
  () => import("./VenueMap").then((mod) => mod.VenueMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[220px] w-full flex-col items-center justify-center rounded-sm border border-slate-300 bg-slate-100 p-6 text-center dark:border-slate-700 dark:bg-slate-900">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-700 dark:border-slate-700 dark:border-t-emerald-400" />
        <p className="mt-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
          Đang tải bản đồ...
        </p>
      </div>
    ),
  },
);

export function MapWrapper(props: ComponentProps<typeof VenueMap>) {
  return <DynamicVenueMap {...props} />;
}
