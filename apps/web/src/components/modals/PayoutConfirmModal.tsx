"use client";

import { useState } from "react";
import { CheckCircle2, X, AlertCircle, Trophy } from "lucide-react";

interface PayoutConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalEscrowHeld: number;
  sessionTitle: string;
  hostBank?: {
    bankId?: string;
    bankName?: string;
    accountNumber?: string;
    accountHolder?: string;
  } | null;
  onConfirmPayout: () => Promise<void>;
  onBankUpdated?: () => void;
}

export function PayoutConfirmModal({
  isOpen,
  onClose,
  totalEscrowHeld,
  sessionTitle,
  onConfirmPayout,
}: PayoutConfirmModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleComplete = async () => {
    try {
      setIsSubmitting(true);
      setErrorMsg(null);
      await onConfirmPayout();
      onClose();
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.message ||
          err.message ||
          "Có lỗi khi xác nhận hoàn tất buổi chơi, vui lòng thử lại.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fadeUp">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-emerald-600">
          <Trophy className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">
            Hoàn Tất Buổi Chơi
          </span>
        </div>

        <h3 className="mt-1.5 text-xl font-black text-slate-900">
          Xác nhận kết thúc buổi giao lưu
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Buổi chơi: <span className="font-semibold text-slate-800">{sessionTitle}</span>
        </p>

        <div className="my-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center space-y-1">
          <span className="text-xs font-medium text-emerald-800">
            Tổng tiền cọc P2P thành viên đã chuyển trực tiếp cho Host:
          </span>
          <div className="text-2xl font-black text-emerald-700">
            {totalEscrowHeld.toLocaleString("vi-VN")} đ
          </div>
          <p className="text-[11px] text-slate-600">
            Sau khi xác nhận hoàn tất, buổi chơi sẽ chuyển sang trạng thái Hoàn thành và bạn được cộng <strong>+3 điểm uy tín Host</strong>.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-3 flex items-center gap-1.5 text-xs text-rose-600">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-2xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
          >
            Để sau
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleComplete}
            className="flex-[2] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-50 transition"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{isSubmitting ? "Đang cập nhật..." : "Xác nhận hoàn tất"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
