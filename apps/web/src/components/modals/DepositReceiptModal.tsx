"use client";

import { CheckCircle2, Copy, QrCode, X, Clock } from "lucide-react";
import { useState } from "react";

interface DepositReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: {
    title: string;
    venueName: string;
    datetime: string;
    depositAmount?: number;
    cancelPolicyHours?: number;
    checkInCode?: string;
  };
  player: {
    paidAmount?: number;
    checkInAt?: string;
    attendanceStatus?: string;
  };
  orderCode?: string;
}

export function DepositReceiptModal({
  isOpen,
  onClose,
  session,
  player,
  orderCode,
}: DepositReceiptModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const depositAmount = player.paidAmount || session.depositAmount || 50000;
  const policyHours = session.cancelPolicyHours || 12;

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-fadeUp">
      <div className="relative w-full max-w-md overflow-hidden rounded-sm border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-sm p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Receipt Header */}
        <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
          <QrCode className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">
            Ghi Nhận Chuyển Khoản P2P
          </span>
        </div>

        <h3 className="mt-1.5 text-xl font-black text-slate-900 dark:text-slate-100">
          Thông tin xác nhận cọc giữ chỗ
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Chủ kèo (Host) đã xác nhận nhận khoản chuyển khoản trực tiếp từ bạn.
        </p>

        {/* Big Amount Card */}
        <div className="my-4 rounded-sm border border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/70 dark:bg-emerald-950/50 p-4 text-center">
          <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            Số tiền cọc Host đã xác nhận
          </span>
          <div className="mt-1 text-3xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
            {depositAmount.toLocaleString("vi-VN")} đ
          </div>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-sm bg-emerald-100 dark:bg-emerald-900/70 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Chuyển khoản trực tiếp P2P · Đã chốt slot</span>
          </div>
        </div>

        {/* Details Grid */}
        <div className="space-y-2.5 rounded-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3.5 text-xs text-slate-700 dark:text-slate-300">
          <div className="flex items-start justify-between">
            <span className="text-slate-500 dark:text-slate-400">Buổi chơi:</span>
            <span className="max-w-[220px] text-right font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
              {session.title}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200/80 dark:border-slate-700 pt-2">
            <span className="text-slate-500 dark:text-slate-400">Sân cầu lông:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {session.venueName}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200/80 dark:border-slate-700 pt-2">
            <span className="text-slate-500 dark:text-slate-400">Thời gian đánh:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {new Date(session.datetime).toLocaleString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </span>
          </div>

          {orderCode && (
            <div className="flex items-center justify-between border-t border-slate-200/80 dark:border-slate-700 pt-2">
              <span className="text-slate-500 dark:text-slate-400">Mã tham chiếu P2P:</span>
              <div className="flex items-center gap-1.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                <span>{orderCode}</span>
                <button
                  type="button"
                  onClick={() => copyCode(orderCode)}
                  className="text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400"
                  title="Sao chép"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                {copied && <span className="text-[10px] text-emerald-600 dark:text-emerald-400">Đã chép</span>}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-200/80 dark:border-slate-700 pt-2">
            <span className="text-slate-500 dark:text-slate-400">Trạng thái điểm danh:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {player.attendanceStatus === "attended"
                ? "Đã có mặt tại sân"
                : "Đã chốt slot (Chờ đến sân)"}
            </span>
          </div>
        </div>

        {/* Cancellation Community Rule */}
        <div className="mt-3.5 rounded-sm border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/50 p-3 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 shadow-xs">
          <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100 mb-1">
            <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Quy ước hủy slot & lưu ý P2P:</span>
          </div>
          <p>
            • Hủy trước <strong>{policyHours} tiếng</strong>: Hãy nhắn trực tiếp Host trong phòng chat để Host chuyển hoàn lại tiền cọc.
          </p>
          <p>
            • Hủy sát giờ hoặc không đến: Có thể không được hoàn cọc theo thỏa thuận với Host và bị trừ 15 điểm uy tín cộng đồng.
          </p>
          <p>
            • Lưu ý: Nền tảng không thu giữ tiền hộ; mọi giao dịch là trực tiếp giữa người chơi và Chủ kèo.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-sm bg-slate-900 py-3 text-xs font-bold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white transition"
        >
          Đóng thông tin
        </button>
      </div>
    </div>
  );
}
