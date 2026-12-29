import { ShieldCheck, Star } from "lucide-react";
import { SkillBadge } from "@/components/ui/SkillBadge";
import { getDefaultAvatar } from "@/lib/badminton-avatars";

export type PlayerCardProps = {
  player: {
    id: string;
    name: string;
    avatar?: string;
    gender?: string;
    city?: string;
    district?: string;
    rating?: number;
    reputation?: number;
    skillLevel?: string;
    totalMatches?: number;
    isVerifiedHost?: boolean;
    hostedMatchesCount?: number;
  };
};

export function PlayerCard({ player }: PlayerCardProps) {
  const isVerified =
    player.isVerifiedHost || (player.hostedMatchesCount ?? 0) >= 3;
  const isLowReputation = (player.reputation ?? 100) < 70;
  const avatarUrl =
    player.avatar || getDefaultAvatar(player.name, player.id, player.gender);

  return (
    <article className="rounded-sm border border-slate-300/90 bg-white p-4 dark:border-slate-700/90 dark:bg-slate-900">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-sm border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
          <img
            src={avatarUrl}
            alt={player.name}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
              {player.name}
            </h3>
            {isVerified && (
              <span
                className="inline-flex items-center gap-1 rounded-sm border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300"
                title="Host đã tổ chức nhiều trận thành công"
              >
                <ShieldCheck className="h-3 w-3" />
                <span>Host uy tín</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {player.city ?? "Hồ Chí Minh"}{" "}
            {player.district ? `· ${player.district}` : ""}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <SkillBadge level={player.skillLevel ?? "TB"} />
        <span className="inline-flex items-center gap-1 rounded-sm bg-slate-50 border border-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 tabular-nums">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          {player.rating?.toFixed(1) ?? "5.0"}
        </span>
        {isLowReputation && (
          <span className="inline-flex items-center rounded-sm border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
            Uy tín thấp
          </span>
        )}
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm text-slate-600 dark:text-slate-300 tabular-nums">
        <div className="rounded-sm bg-slate-50 p-2.5 border border-slate-200 dark:bg-slate-800/70 dark:border-slate-700">
          <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Điểm uy tín</dt>
          <dd className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
            {player.reputation ?? 100} / 100
          </dd>
        </div>
        <div className="rounded-sm bg-slate-50 p-2.5 border border-slate-200 dark:bg-slate-800/70 dark:border-slate-700">
          <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Số trận đã đấu</dt>
          <dd className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
            {player.totalMatches ?? 0} trận
          </dd>
        </div>
      </dl>
    </article>
  );
}
