"use client";

import React, { useRef, useState, useMemo, useCallback, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { SkillBadge } from "@/components/ui/SkillBadge";
import { ALL_SKILLS } from "@/lib/skills";
export { ALL_SKILLS };

export const SKILL_PRESETS = [
  {
    label: "Nhập môn & Vui vẻ",
    rangeLabel: "Newbie – Yếu+",
    minIdx: 0,
    maxIdx: 2,
  },
  {
    label: "Trung bình yếu",
    rangeLabel: "TBY- – TBY+",
    minIdx: 3,
    maxIdx: 5,
  },
  {
    label: "Trung bình (TB)",
    rangeLabel: "TB- – TB+",
    minIdx: 6,
    maxIdx: 8,
  },
  {
    label: "Trung bình khá",
    rangeLabel: "TBY – Khá",
    minIdx: 4,
    maxIdx: 10,
  },
  {
    label: "Khá & Bán chuyên",
    rangeLabel: "Khá- – Trình giải",
    minIdx: 9,
    maxIdx: 14,
  },
  {
    label: "Mọi trình độ",
    rangeLabel: "Tự do",
    minIdx: 0,
    maxIdx: 14,
  },
];

// Major landmarks to display label on mobile & desktop
const MAJOR_TICKS = new Set([0, 1, 4, 7, 10, 12, 14]);

export type DualSkillRangeSliderProps = {
  selectedSkills: string[];
  onChange: (skills: string[]) => void;
  className?: string;
};

// Subtle haptic vibration for supported mobile devices (Android, Chrome, etc.)
function triggerHaptic() {
  if (typeof window !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(8);
    } catch { }
  }
}

export function DualSkillRangeSlider({
  selectedSkills,
  onChange,
  className = "",
}: DualSkillRangeSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  // Compute current min & max index based on selected skills
  const { minIdx, maxIdx } = useMemo(() => {
    if (!selectedSkills || selectedSkills.length === 0) {
      return { minIdx: 7, maxIdx: 7 }; // default TB
    }
    let min = ALL_SKILLS.length - 1;
    let max = 0;
    for (const s of selectedSkills) {
      const idx = ALL_SKILLS.indexOf(s as any);
      if (idx !== -1) {
        if (idx < min) min = idx;
        if (idx > max) max = idx;
      }
    }
    if (min > max) {
      return { minIdx: 7, maxIdx: 7 };
    }
    return { minIdx: min, maxIdx: max };
  }, [selectedSkills]);

  const totalSteps = ALL_SKILLS.length - 1;

  // Active dragging state
  // "min" = dragging left thumb
  // "max" = dragging right thumb
  // "both" = both thumbs at same point, waiting for drag direction
  const [dragMode, setDragMode] = useState<"min" | "max" | "both" | null>(null);

  // Continuous visual percentage while dragging (for 60fps buttery smooth visual feedback)
  const [liveMinPct, setLiveMinPct] = useState<number | null>(null);
  const [liveMaxPct, setLiveMaxPct] = useState<number | null>(null);

  // Refs to avoid stale closures in window event handlers
  const dragModeRef = useRef<"min" | "max" | "both" | null>(null);
  dragModeRef.current = dragMode;

  const minIdxRef = useRef(minIdx);
  minIdxRef.current = minIdx;
  const maxIdxRef = useRef(maxIdx);
  maxIdxRef.current = maxIdx;

  const startXRef = useRef<number>(0);
  const lastVibratedIdxRef = useRef<{ min: number; max: number }>({
    min: minIdx,
    max: maxIdx,
  });

  const commitRange = useCallback(
    (newMin: number, newMax: number) => {
      const clampedMin = Math.max(0, Math.min(ALL_SKILLS.length - 1, newMin));
      const clampedMax = Math.max(0, Math.min(ALL_SKILLS.length - 1, newMax));
      const start = Math.min(clampedMin, clampedMax);
      const end = Math.max(clampedMin, clampedMax);

      // Check if values actually changed to avoid unnecessary renders
      if (start === minIdxRef.current && end === maxIdxRef.current) {
        return;
      }

      const slice = ALL_SKILLS.slice(start, end + 1);
      onChange([...slice]);
    },
    [onChange],
  );

  // Calculate percentage and index from clientX
  const getPositionFromClientX = useCallback(
    (clientX: number) => {
      if (!trackRef.current) return { pct: 0, idx: 0 };
      const rect = trackRef.current.getBoundingClientRect();
      if (rect.width <= 0) return { pct: 0, idx: 0 };
      const rawPct = ((clientX - rect.left) / rect.width) * 100;
      const clampedPct = Math.max(0, Math.min(100, rawPct));
      const idx = Math.round((clampedPct / 100) * totalSteps);
      return { pct: clampedPct, idx: Math.max(0, Math.min(totalSteps, idx)) };
    },
    [totalSteps],
  );

  // GLOBAL WINDOW POINTER LISTENERS DURING DRAGGING
  // This guarantees silky-smooth dragging even when finger moves fast or off-element
  useEffect(() => {
    if (!dragMode) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragModeRef.current || !trackRef.current) return;

      const { pct, idx } = getPositionFromClientX(e.clientX);
      const currentMinIdx = minIdxRef.current;
      const currentMaxIdx = maxIdxRef.current;
      const currentMinPct = (currentMinIdx / totalSteps) * 100;
      const currentMaxPct = (currentMaxIdx / totalSteps) * 100;

      // When both thumbs are at same point, resolve direction
      if (dragModeRef.current === "both") {
        const deltaX = e.clientX - startXRef.current;
        if (Math.abs(deltaX) >= 3) {
          if (deltaX < 0) {
            dragModeRef.current = "min";
            setDragMode("min");
          } else {
            dragModeRef.current = "max";
            setDragMode("max");
          }
        }
        return;
      }

      if (dragModeRef.current === "min") {
        // Min thumb cannot exceed max
        const boundedPct = Math.min(pct, currentMaxPct);
        setLiveMinPct(boundedPct);

        const newMinIdx = Math.min(idx, currentMaxIdx);
        if (newMinIdx !== lastVibratedIdxRef.current.min) {
          lastVibratedIdxRef.current.min = newMinIdx;
          triggerHaptic();
          commitRange(newMinIdx, currentMaxIdx);
        }
      } else if (dragModeRef.current === "max") {
        // Max thumb cannot go below min
        const boundedPct = Math.max(pct, currentMinPct);
        setLiveMaxPct(boundedPct);

        const newMaxIdx = Math.max(idx, currentMinIdx);
        if (newMaxIdx !== lastVibratedIdxRef.current.max) {
          lastVibratedIdxRef.current.max = newMaxIdx;
          triggerHaptic();
          commitRange(currentMinIdx, newMaxIdx);
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      // Finalize and snap to discrete step
      if (dragModeRef.current) {
        const { idx } = getPositionFromClientX(e.clientX);
        const currentMinIdx = minIdxRef.current;
        const currentMaxIdx = maxIdxRef.current;

        if (dragModeRef.current === "min") {
          const finalMin = Math.min(idx, currentMaxIdx);
          commitRange(finalMin, currentMaxIdx);
        } else if (dragModeRef.current === "max") {
          const finalMax = Math.max(idx, currentMinIdx);
          commitRange(currentMinIdx, finalMax);
        }

        setLiveMinPct(null);
        setLiveMaxPct(null);
        setDragMode(null);
        dragModeRef.current = null;
      }
    };

    const handlePointerCancel = () => {
      setLiveMinPct(null);
      setLiveMaxPct(null);
      setDragMode(null);
      dragModeRef.current = null;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: false });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    window.addEventListener("pointercancel", handlePointerCancel, { passive: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
    };
  }, [dragMode, getPositionFromClientX, commitRange, totalSteps]);

  // Handle direct pointer down on the track or thumb
  const startDrag = (thumb: "min" | "max" | "both", clientX: number) => {
    startXRef.current = clientX;
    dragModeRef.current = thumb;
    setDragMode(thumb);
    triggerHaptic();
  };

  const handleTrackPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    const { pct, idx } = getPositionFromClientX(e.clientX);
    const distToMin = Math.abs(idx - minIdx);
    const distToMax = Math.abs(idx - maxIdx);

    if (minIdx === maxIdx) {
      if (idx < minIdx) {
        commitRange(idx, maxIdx);
        setLiveMinPct(pct);
        startDrag("min", e.clientX);
      } else if (idx > maxIdx) {
        commitRange(minIdx, idx);
        setLiveMaxPct(pct);
        startDrag("max", e.clientX);
      } else {
        startDrag("both", e.clientX);
      }
      return;
    }

    if (idx < minIdx) {
      commitRange(idx, maxIdx);
      setLiveMinPct(pct);
      startDrag("min", e.clientX);
    } else if (idx > maxIdx) {
      commitRange(minIdx, idx);
      setLiveMaxPct(pct);
      startDrag("max", e.clientX);
    } else {
      if (distToMin <= distToMax) {
        commitRange(idx, maxIdx);
        setLiveMinPct(pct);
        startDrag("min", e.clientX);
      } else {
        commitRange(minIdx, idx);
        setLiveMaxPct(pct);
        startDrag("max", e.clientX);
      }
    }
  };

  // Keyboard navigation
  const handleKeyDown =
    (thumb: "min" | "max") => (e: React.KeyboardEvent) => {
      if (thumb === "min") {
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          commitRange(Math.max(0, minIdx - 1), maxIdx);
        } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          commitRange(Math.min(maxIdx, minIdx + 1), maxIdx);
        }
      } else {
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          commitRange(minIdx, Math.max(minIdx, maxIdx - 1));
        } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          commitRange(minIdx, Math.min(totalSteps, maxIdx + 1));
        }
      }
    };

  // Visual percentages: use live continuous percentage while dragging for 0-latency tracking
  const minPercent = liveMinPct ?? (minIdx / totalSteps) * 100;
  const maxPercent = liveMaxPct ?? (maxIdx / totalSteps) * 100;

  const minSkillName = ALL_SKILLS[minIdx];
  const maxSkillName = ALL_SKILLS[maxIdx];
  const isSingleLevel = minIdx === maxIdx;
  const isDragging = dragMode !== null;

  // Tooltip collision detection
  const tooltipsClose = Math.abs(maxPercent - minPercent) < 14;

  return (
    <div className={`space-y-6 select-none ${className}`}>
      {/* Header Info & Live Skill Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Trình độ <span className="text-rose-500">*</span>
          </span>
        </div>

      </div>

      {/* DUAL SLIDER BOX */}
      <div
        className="relative rounded-sm border border-slate-300 bg-slate-50 p-4 pt-6 touch-none dark:border-slate-700 dark:bg-slate-800/60"
        style={{ touchAction: "none" }}
      >
        <div className="relative mx-2 sm:mx-5">
          {/* SLIDER TRACK CONTAINER */}
          <div
            ref={trackRef}
            onPointerDown={handleTrackPointerDown}
            className="relative h-2.5 w-full cursor-pointer rounded-sm bg-slate-200 dark:bg-slate-700 flex items-center touch-none"
            style={{ touchAction: "none" }}
          >
            {/* Active Range Highlight Track */}
            <div
              className={`absolute top-0 h-full rounded-sm bg-emerald-700 dark:bg-emerald-500 ${isDragging ? "transition-none" : "transition-all duration-150"
                }`}
              style={{
                left: `${minPercent}%`,
                width: `${Math.max(2, maxPercent - minPercent)}%`,
              }}
            />

            {/* LEFT THUMB (MIN SKILL) */}
            <div
              role="slider"
              tabIndex={0}
              aria-label="Trình độ tối thiểu"
              aria-valuenow={minIdx}
              aria-valuemin={0}
              aria-valuemax={maxIdx}
              aria-valuetext={minSkillName}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                startDrag(minIdx === maxIdx ? "both" : "min", e.clientX);
              }}
              onKeyDown={handleKeyDown("min")}
              style={{ left: `${minPercent}%` }}
              className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 h-6 w-6 rounded-sm border-2 border-emerald-800 bg-white dark:border-emerald-400 dark:bg-slate-900 shadow-sm cursor-grab active:cursor-grabbing focus:outline-none flex items-center justify-center touch-none select-none before:absolute before:-inset-3 before:content-[''] ${isDragging ? "transition-none" : "transition-all duration-150"
                } ${dragMode === "min" || dragMode === "both"
                  ? "z-30 border-slate-900 dark:border-white"
                  : ""
                }`}
            >
              <div className="h-2 w-0.5 bg-emerald-800 dark:bg-emerald-400" />
            </div>

            {/* RIGHT THUMB (MAX SKILL) */}
            <div
              role="slider"
              tabIndex={0}
              aria-label="Trình độ tối đa"
              aria-valuenow={maxIdx}
              aria-valuemin={minIdx}
              aria-valuemax={totalSteps}
              aria-valuetext={maxSkillName}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                startDrag(minIdx === maxIdx ? "both" : "max", e.clientX);
              }}
              onKeyDown={handleKeyDown("max")}
              style={{ left: `${maxPercent}%` }}
              className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 h-6 w-6 rounded-sm border-2 border-slate-900 bg-white dark:border-slate-200 dark:bg-slate-900 shadow-sm cursor-grab active:cursor-grabbing focus:outline-none flex items-center justify-center touch-none select-none before:absolute before:-inset-3 before:content-[''] ${isDragging ? "transition-none" : "transition-all duration-150"
                } ${dragMode === "max" || dragMode === "both"
                  ? "z-30 border-emerald-700 dark:border-emerald-400"
                  : ""
                }`}
            >
              <div className="h-2 w-0.5 bg-slate-900 dark:bg-slate-200" />
            </div>
          </div>

          {/* TICK MARKS & LABELS */}
          <div className="relative mt-4 h-10 w-full touch-none select-none">
            {ALL_SKILLS.map((skill, index) => {
              const tickPercent = (index / totalSteps) * 100;
              const isMajor = MAJOR_TICKS.has(index);
              const isInRange = index >= minIdx && index <= maxIdx;
              const isEndpoint = index === minIdx || index === maxIdx;

              return (
                <div
                  key={skill}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    const distToMin = Math.abs(index - minIdx);
                    const distToMax = Math.abs(index - maxIdx);
                    if (minIdx === maxIdx) {
                      if (index < minIdx) {
                        commitRange(index, maxIdx);
                        startDrag("min", e.clientX);
                      } else if (index > maxIdx) {
                        commitRange(minIdx, index);
                        startDrag("max", e.clientX);
                      }
                      return;
                    }
                    if (index < minIdx) {
                      commitRange(index, maxIdx);
                      startDrag("min", e.clientX);
                    } else if (index > maxIdx) {
                      commitRange(minIdx, index);
                      startDrag("max", e.clientX);
                    } else if (distToMin <= distToMax) {
                      commitRange(index, maxIdx);
                      startDrag("min", e.clientX);
                    } else {
                      commitRange(minIdx, index);
                      startDrag("max", e.clientX);
                    }
                  }}
                  className="group absolute -translate-x-1/2 cursor-pointer flex flex-col items-center py-1 px-1 touch-none"
                  style={{ left: `${tickPercent}%` }}
                >
                  <div
                    className={`transition-all ${isEndpoint
                      ? "h-3 w-0.5 bg-slate-900 dark:bg-slate-100"
                      : isInRange
                        ? "h-2 w-0.5 bg-emerald-700 dark:bg-emerald-400"
                        : isMajor
                          ? "h-2 w-0.5 bg-slate-400 group-hover:bg-slate-600 dark:bg-slate-600 dark:group-hover:bg-slate-400"
                          : "h-1 w-0.5 bg-slate-300 group-hover:bg-slate-500 dark:bg-slate-700 dark:group-hover:bg-slate-500"
                      }`}
                  />

                  {isMajor ? (
                    <span
                      className={`mt-1 text-[11px] transition whitespace-nowrap ${isEndpoint
                        ? "font-bold text-slate-900 dark:text-slate-100"
                        : isInRange
                          ? "font-semibold text-emerald-800 dark:text-emerald-400"
                          : "font-medium text-slate-500 group-hover:text-slate-900 dark:text-slate-400 dark:group-hover:text-slate-200"
                        }`}
                    >
                      {skill}
                    </span>
                  ) : (
                    <span className="hidden sm:inline text-[9px] text-slate-400 dark:text-slate-500 font-normal mt-1 opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                      {skill}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Range Summary Bar */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Đã chọn:
            </span>
            <span className="rounded-sm border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              {minSkillName}
            </span>
            {!isSingleLevel && (
              <>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                <span className="rounded-sm border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                  {maxSkillName}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
