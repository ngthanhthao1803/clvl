"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Copy,
  QrCode,
  X,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Send,
  Loader2,
  Info,
} from "lucide-react";
import { paymentsApi } from "@/lib/api";

interface PaymentQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderData: {
    orderCode: string;
    amount: number;
    transferContent: string;
    qrCodeUrl: string;
    checkoutUrl?: string;
    hostName?: string;
    mode?: string;
    playerReportedPaid?: boolean;
    bankInfo: {
      bankName: string;
      accountNumber: string;
      accountHolder: string;
      bin?: string;
    };
    cancelPolicyHours?: number;
  } | null;
  onConfirmPayment: (
    orderCode: string,
    extra?: { bankTransactionId?: string },
  ) => Promise<void>;
}

export function PaymentQRModal({
  isOpen,
  onClose,
  orderData,
  onConfirmPayment,
}: PaymentQRModalProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportedSuccess, setReportedSuccess] = useState(false);
  const [hostConfirmed, setHostConfirmed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showManualRef, setShowManualRef] = useState(false);
  const [transactionRef, setTransactionRef] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setReportedSuccess(false);
      setHostConfirmed(false);
      setErrorMsg(null);
      setTransactionRef("");
      setShowManualRef(false);
      return;
    }
    if (orderData?.playerReportedPaid) {
      setReportedSuccess(true);
    }
  }, [isOpen, orderData?.playerReportedPaid]);

  // Kiểm tra định kỳ xem Host đã xác nhận duyệt slot chưa
  useEffect(() => {
    if (!isOpen || !orderData?.orderCode || hostConfirmed) return;

    let isMounted = true;
    const interval = setInterval(async () => {
      try {
        const res = await paymentsApi.getPaymentStatus(orderData.orderCode);
        const payment = res.data?.data?.payment;
        if (
          isMounted &&
          payment &&
          (payment.status === "completed" || payment.status === "escrow_held")
        ) {
          setHostConfirmed(true);
          setTimeout(() => {
            onClose();
          }, 1800);
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời
      }
    }, 5000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isOpen, orderData?.orderCode, hostConfirmed, onClose]);

  if (!isOpen || !orderData) return null;

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleReportTransferred = async () => {
    try {
      setIsSubmitting(true);
      setErrorMsg(null);
      await onConfirmPayment(orderData.orderCode, {
        bankTransactionId: transactionRef.trim() || undefined,
      });
      setReportedSuccess(true);
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.message ||
          "Có lỗi khi gửi thông báo tới Host, vui lòng thử lại.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-fadeUp overflow-y-auto">
      <div className="relative my-auto w-full max-w-md overflow-hidden rounded-sm border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-sm p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
          <QrCode className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">
            VietQR Chuyển Khoản Trực Tiếp (P2P)
          </span>
        </div>

        <h3 className="mt-1.5 text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
          Chuyển khoản cọc trực tiếp cho Chủ kèo
        </h3>

        {/* P2P Transparency Banner */}
        <div className="mt-3 rounded-sm border border-amber-200 bg-amber-50/80 p-3 text-[11.5px] leading-relaxed text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200 flex items-start gap-2">
          <Info className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div>
            <p className="font-bold">Giao dịch trực tiếp Người chơi ↔ Host:</p>
            <p className="mt-0.5 text-amber-800 dark:text-amber-300">
              Mã QR chuyển tiền <strong>thẳng vào tài khoản ngân hàng của Chủ kèo</strong>.
              Website chỉ tạo mã QR tiện lợi, <strong>không thu hộ và không giữ tiền</strong>.
              Vui lòng kiểm tra kỹ tên Chủ kèo trước khi chuyển.
            </p>
          </div>
        </div>

        {/* QR Code — ALWAYS white background for reliable bank app scanning */}
        <div className="my-4 flex flex-col items-center justify-center">
          <div className="rounded-sm border-2 border-slate-200 bg-white dark:border-slate-700 dark:bg-white p-3 shadow-sm">
            {orderData.qrCodeUrl ? (
              <img
                src={orderData.qrCodeUrl}
                alt="VietQR P2P code"
                className="h-48 w-48 rounded-sm object-contain bg-white"
              />
            ) : (
              <div className="flex h-48 w-48 items-center justify-center text-slate-400 text-xs">
                Đang tải mã QR...
              </div>
            )}
          </div>
          <span className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Quét bằng app ngân hàng bất kỳ (Chuyển khoản nhanh Napas 24/7)
          </span>
        </div>

        {/* Transfer details */}
        <div className="space-y-2 rounded-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Số tiền cọc:</span>
            <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
              {orderData.amount.toLocaleString("vi-VN")} đ
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-700 pt-2">
            <span className="text-slate-500 dark:text-slate-400">Chủ tài khoản (Host):</span>
            <span className="font-bold uppercase text-slate-900 dark:text-slate-100">
              {orderData.bankInfo.accountHolder}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-700 pt-2">
            <span className="text-slate-500 dark:text-slate-400">Ngân hàng:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {orderData.bankInfo.bankName}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-700 pt-2">
            <span className="text-slate-500 dark:text-slate-400">Số tài khoản:</span>
            <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
              <span className="font-mono">{orderData.bankInfo.accountNumber}</span>
              <button
                type="button"
                onClick={() =>
                  copyToClipboard(
                    orderData.bankInfo.accountNumber,
                    "accountNumber",
                  )
                }
                className="text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400"
                title="Sao chép"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              {copiedField === "accountNumber" && (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400">Đã chép</span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-700 pt-2">
            <span className="text-slate-500 dark:text-slate-400">Nội dung chuyển khoản:</span>
            <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-400">
              <span>{orderData.transferContent}</span>
              <button
                type="button"
                onClick={() =>
                  copyToClipboard(orderData.transferContent, "transferContent")
                }
                className="text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400"
                title="Sao chép"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              {copiedField === "transferContent" && (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400">Đã chép</span>
              )}
            </div>
          </div>
        </div>

        {/* Optional Manual Reference input toggle */}
        {!reportedSuccess && !hostConfirmed && (
          <div className="mt-2 text-right">
            <button
              type="button"
              onClick={() => setShowManualRef(!showManualRef)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 transition"
            >
              <span>Nhập mã giao dịch ngân hàng (tùy chọn)</span>
              {showManualRef ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          </div>
        )}

        {showManualRef && !reportedSuccess && !hostConfirmed && (
          <div className="mt-2 rounded-sm border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70 p-2.5">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Mã tham chiếu / Mã giao dịch từ app ngân hàng (giúp Host đối chiếu nhanh):
            </label>
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="Ví dụ: FT260918123456 hoặc 982736"
              className="w-full rounded-sm border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
        )}

        {/* Quy ước hủy slot */}
        <div className="mt-3 rounded-sm bg-slate-50 p-2.5 text-[11px] text-slate-600 border border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700 leading-relaxed">
          <strong>Quy ước cộng đồng:</strong> Sau khi chuyển khoản thành công, hãy bấm nút{" "}
          <strong>&ldquo;Tôi đã chuyển khoản cho Host&rdquo;</strong> bên dưới để hệ thống báo Host kiểm tra tài khoản ngân hàng và duyệt slot cho bạn. Nếu cần hủy trước{" "}
          <strong>{orderData.cancelPolicyHours || 12} tiếng</strong>, vui lòng nhắn trực tiếp cho Host trong phòng chat để nhận hoàn cọc.
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-sm bg-rose-50 p-3 border border-rose-200 text-xs text-rose-700 dark:bg-rose-950/60 dark:border-rose-800/70 dark:text-rose-300 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <p className="text-[11px] leading-relaxed">{errorMsg}</p>
          </div>
        )}

        {hostConfirmed ? (
          <div className="mt-4 flex items-center justify-center gap-2 rounded-sm bg-emerald-600 py-3 text-sm font-semibold text-white shadow-md animate-fadeUp">
            <CheckCircle2 className="h-5 w-5" />
            <span>Host đã xác nhận tiền cọc & chốt slot cho bạn!</span>
          </div>
        ) : reportedSuccess ? (
          <div className="mt-4 space-y-2.5 animate-fadeUp">
            <div className="flex items-start gap-2 rounded-sm bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-800/70 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              <div>
                <p className="font-bold">Đã gửi thông báo tới Chủ kèo (Host)!</p>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-300 mt-0.5">
                  Vui lòng chờ Host kiểm tra tài khoản ngân hàng của mình và bấm duyệt slot. Bạn cũng có thể gửi ảnh biên lai trong phòng chat kèo cho nhanh nhé.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-sm bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white transition"
            >
              Đóng cửa sổ
            </button>
          </div>
        ) : (
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-sm border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition"
            >
              Để sau
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleReportTransferred}
              className="flex-[2] inline-flex items-center justify-center gap-1.5 rounded-sm bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-50 transition"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang gửi báo Host...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Tôi đã chuyển khoản cho Host</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
