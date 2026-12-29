import clsx from "clsx";

type SkillBadgeProps = {
  level: string | string[];
  className?: string;
};

const toneClasses = {
  gray: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  blue: "bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
  green: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
  red: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
} as const;

const resolveTone = (value: string) => {
  if (["Newbie", "Yếu", "Yếu+"].includes(value)) return toneClasses.gray;
  if (["TBY-", "TBY", "TBY+", "TB-", "TB", "TB+"].includes(value)) {
    return toneClasses.blue;
  }
  if (["Khá-", "Khá", "Khá+"].includes(value)) return toneClasses.green;
  if (["Pro", "Bán chuyên", "Trình giải"].includes(value)) {
    return toneClasses.red;
  }
  if (["Beginner", "Intermediate", "Intermediate+"].includes(value)) {
    return toneClasses.blue;
  }
  if (["Advanced", "Advanced+"].includes(value)) return toneClasses.green;
  return toneClasses.gray;
};

export function SkillBadge({ level, className }: SkillBadgeProps) {
  const levels = (Array.isArray(level) ? level : [level]).filter(Boolean);

  if (levels.length === 0) {
    return (
      <span
        className={clsx(
          "inline-flex items-center rounded-sm border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
          className,
        )}
      >
        Tự do
      </span>
    );
  }

  if (levels.length > 1 && levels[0] !== levels[levels.length - 1]) {
    const first = levels[0];
    const last = levels[levels.length - 1];
    return (
      <span
        className={clsx(
          "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[11px] font-semibold",
          resolveTone(last),
          className,
        )}
      >
        <span>{first}</span>
        <span className="opacity-50 font-normal">–</span>
        <span>{last}</span>
      </span>
    );
  }

  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-sm border px-1.5 py-0.5 text-[11px] font-semibold",
        resolveTone(levels[0]),
        className,
      )}
    >
      {levels[0]}
    </span>
  );
}
