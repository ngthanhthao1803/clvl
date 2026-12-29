"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  Send,
  X,
} from "lucide-react";
import { feedbackApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import {
  useFeedbackStore,
  type FeedbackCategory,
} from "@/stores/feedback-store";
import { toast } from "@/stores/toast-store";

const CATEGORIES: Array<{ id: FeedbackCategory; label: string }> = [
  { id: "feature", label: "Đề xuất tính năng" },
  { id: "bug", label: "Báo lỗi" },
  { id: "venue", label: "Bổ sung sân" },
  { id: "ui", label: "Giao diện" },
  { id: "other", label: "Khác" },
];

export function FeedbackModal() {
  const { isOpen, defaultCategory, close } = useFeedbackStore();
  const user = useAuthStore((s) => s.user);

  const [category, setCategory] = useState<FeedbackCategory>(defaultCategory);
  const [message, setMessage] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderContact, setSenderContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCategory(defaultCategory);
      setErrorMsg(null);
      setSubmitted(false);
    }
  }, [isOpen, defaultCategory]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, close]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 5) {
      setErrorMsg("Vui lòng nhập nội dung góp ý ít nhất 5 ký tự.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const pageUrl =
        typeof window !== "undefined" ? window.location.pathname : "";
      await feedbackApi.submit({
        category,
        message: trimmed,
        senderName: user ? undefined : senderName.trim() || undefined,
        senderContact: senderContact.trim() || undefined,
        pageUrl,
      });
      setSubmitted(true);
      setMessage("");
      setSenderContact("");
      toast.success(
        "Đã gửi góp ý tới Admin!",
        "Cảm ơn bạn đã đóng góp giúp danhcaulong.com hoàn thiện hơn.",
      );
      setTimeout(() => {
        close();
      }, 1100);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          "Không thể gửi góp ý lúc này. Vui lòng thử lại sau.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={close}
    >
      <div
        className="w-full max-w-md rounded-sm border border-slate-300 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/70">
              <MessageSquarePlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Gửi góp ý cho Admin
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Đề xuất tính năng, bổ sung sân hoặc báo lỗi nhỏ
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={close}
            aria-label="Đóng hộp thoại góp ý"
            className="rounded-sm p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center space-y-2">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600 dark:text-emerald-400" />
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Cảm ơn bạn đã góp ý!
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Admin sẽ xem xét sớm nhất có thể.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
            {/* Category chips */}
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Chủ đề
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`rounded-sm border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-400 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-500"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Message */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Nội dung góp ý <span className="text-rose-500">*</span>
                </label>
                <span className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                  {message.length}/1500
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="VD: Mong thêm sân cầu lông X ở quận Y, hoặc chỗ Z trên điện thoại bấm hơi khó..."
                className="w-full rounded-sm border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500"
              />
            </div>

            {/* Optional sender info */}
            {user ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>
                    Gửi từ tài khoản:{" "}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {user.name}
                    </strong>
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={120}
                  value={senderContact}
                  onChange={(e) => setSenderContact(e.target.value)}
                  placeholder="SĐT / Zalo liên hệ thêm (không bắt buộc)"
                  className="w-full rounded-sm border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 focus:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-800"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={80}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Tên bạn (không bắt buộc)"
                  className="w-full rounded-sm border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 focus:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-800"
                />
                <input
                  type="text"
                  maxLength={120}
                  value={senderContact}
                  onChange={(e) => setSenderContact(e.target.value)}
                  placeholder="Zalo / Email (không bắt buộc)"
                  className="w-full rounded-sm border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 focus:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-800"
                />
              </div>
            )}

            {errorMsg && (
              <div className="rounded-sm border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={close}
                disabled={submitting}
                className="rounded-sm border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={submitting || message.trim().length < 5}
                className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Đang gửi...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>Gửi góp ý</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
