"use client";

import React, { useId } from "react";
import Link from "next/link";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  href?: string;
  className?: string;
}

export function BrandEmblem({ className = "h-8 w-8" }: { className?: string }) {
  const gradId = `dclBg-${useId().replace(/:/g, "")}`;
  return (
    <svg
      viewBox="0 0 512 512"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#059669" />
          <stop offset="1" stopColor="#065f46" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="36" fill={`url(#${gradId})`} />
      <g transform="rotate(225 256 256) translate(256 256) scale(0.9) translate(-256 -250)">
        <path d="M150 118 Q256 96 362 118 L310 318 L202 318 Z" fill="#ffffff" />
        <g stroke="#047857" strokeWidth="9" strokeLinecap="round" fill="none">
          <path d="M256 310 L256 116" />
          <path d="M229 310 L192 124" />
          <path d="M283 310 L320 124" />
          <path d="M178 200 Q256 186 334 200" strokeWidth="7" />
        </g>
        <rect x="198" y="310" width="116" height="24" rx="5" fill="#064e3b" />
        <path d="M198 334 H314 V340 A58 58 0 0 1 198 340 Z" fill="#f59e0b" />
      </g>
    </svg>
  );
}

export function BrandLogo({
  size = "md",
  showSubtitle = true,
  href = "/",
  className = "",
}: BrandLogoProps) {
  const config = {
    sm: {
      emblemBox: "h-7 w-7",
      titleText: "text-sm",
      subtitleText: "text-[9px]",
      gap: "gap-2",
    },
    md: {
      emblemBox: "h-8 w-8",
      titleText: "text-base",
      subtitleText: "text-[10px]",
      gap: "gap-2.5",
    },
    lg: {
      emblemBox: "h-10 w-10",
      titleText: "text-xl",
      subtitleText: "text-[11px]",
      gap: "gap-3",
    },
  }[size];

  const content = (
    <div
      className={`group inline-flex items-center ${config.gap} ${className} select-none cursor-pointer`}
    >
      <div className={`relative ${config.emblemBox} shrink-0 rounded-sm overflow-hidden`}>
        <BrandEmblem className="h-full w-full" />
      </div>

      <div className="flex flex-col text-left">
        <span
          className={`font-extrabold tracking-tight text-slate-900 dark:text-slate-100 ${config.titleText} leading-none group-hover:text-emerald-800 dark:group-hover:text-emerald-400 transition-colors`}
        >
          CLVL
        </span>
        {showSubtitle && (
          <span
            className={`hidden sm:block font-medium tracking-wide text-slate-500 dark:text-slate-400 ${config.subtitleText} mt-0.5 leading-none`}
          >
            danhcaulong.com
          </span>
        )}
      </div>
    </div>
  );

  if (!href) return content;

  return (
    <Link href={href as any} className="outline-none inline-block">
      {content}
    </Link>
  );
}
