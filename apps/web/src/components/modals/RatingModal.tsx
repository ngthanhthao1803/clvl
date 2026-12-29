"use client";

import { useState } from "react";
import { Star, X } from "lucide-react";

type RatingModalProps = {
  isOpen: boolean;
  onClose: () => void;
  targetName?: string;
  sessionTitle?: string;
  onSubmit: (payload: {
    overall: number;
    skill: number;
    attitude: number;
    punctuality: number;
    comment: string;
  }) => Promise<void> | void;
};

function StarSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= value;
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              aria-label={`${label}: ${star} sao`}
              className="p-0.5 transition-colors"
            >
              <Star
                className={`h-5 w-5 ${
                  active
                    ? "fill-amber-400 text-amber-500"
                    : "text-slate-300 hover:text-amber-300 dark:text-slate-600 dark:hover:text-amber-400"
                }`}
              />
            </button>
          );
        })}
        <span className="ml-1.5 w-6 text-right text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
          {value}/5
        </span>
      </div>
    </div>
  );
}

export function RatingModal({
  isOpen,
  onClose,
  targetName,
  sessionTitle,
  onSubmit,
}: RatingModalProps) {
  const [overall, setOverall] = useState(5);
  const [skill, setSkill] = useState(5);
  const [attitude, setAttitude] = useState(5);
  const [punctuality, setPunctuality] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) {
    return null;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ overall, skill, attitude, punctuality, comment });
      setComment("");
      onClose();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Không thể gửi đánh giá. Có thể bạn đã đánh giá buổi chơi này rồi.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/70 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-sm border border-slate-300 bg-white p-5 shadow-lg dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Đánh giá buổi chơi{targetName ? ` · ${targetName}` : ""}
            </h3>
            {sessionTitle && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {sessionTitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-sm border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          <StarSelector
            label="Tổng quan buổi chơi"
            value={overall}
            onChange={setOverall}
          />
          <StarSelector
            label="Đúng trình độ cam kết"
            value={skill}
            onChange={setSkill}
          />
          <StarSelector
            label="Thái độ & hòa đồng"
            value={attitude}
            onChange={setAttitude}
          />
          <StarSelector
            label="Đúng giờ & tổ chức"
            value={punctuality}
            onChange={setPunctuality}
          />
        </div>

        <label className="mt-3 block">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Nhận xét ngắn (không bắt buộc)
          </span>
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={3}
            maxLength={500}
            placeholder="Ví dụ: Sân đẹp, tổ chức đúng giờ, trình độ đồng đều..."
            className="mt-1.5 w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
          />
        </label>

        <div className="mt-4 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-sm border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-sm bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50"
          >
            {submitting ? "Đang gửi..." : "Gửi đánh giá"}
          </button>
        </div>
      </form>
    </div>
  );
}
