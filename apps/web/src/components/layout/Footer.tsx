"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Smartphone, Download, X, MessageSquarePlus } from "lucide-react";
import { BrandEmblem } from "@/components/ui/BrandLogo";
import { useFeedbackStore } from "@/stores/feedback-store";

export function Footer() {
  const openFeedback = useFeedbackStore((s) => s.open);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      return;
    }
    setShowIosGuide(true);
  };

  return (
    <footer className="mt-10 border-t border-slate-200 bg-white pb-20 lg:pb-8 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <div className="mx-auto max-w-7xl px-3 pt-6 sm:px-6 lg:px-8">
        {/* Compact PWA Install Strip */}
        {!isStandalone && (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-sm border border-slate-300/90 bg-slate-50 px-4 py-3 dark:border-slate-700/90 dark:bg-slate-800/60">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950">
                <Smartphone className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                  Cài đặt lối tắt trên điện thoại
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Mở nhanh từ màn hình chính, theo dõi lịch đánh và bản đồ sân thuận tiện hơn.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center justify-center gap-1.5 rounded-sm border border-slate-300 bg-white hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
              <span>Thêm vào màn hình chính</span>
            </button>
          </div>
        )}

        {/* Mobile Install Guide Modal */}
        {showIosGuide && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4"
            onClick={() => setShowIosGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-sm border border-slate-300 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Hướng dẫn cài đặt ứng dụng web
                </h4>
                <button
                  type="button"
                  onClick={() => setShowIosGuide(false)}
                  className="rounded-sm p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <div className="rounded-sm bg-slate-50 p-3 space-y-2 border border-slate-200 dark:bg-slate-800/70 dark:border-slate-700">
                  <p>
                    <strong className="text-slate-900 dark:text-slate-100">iPhone (Safari):</strong> Chọn nút{" "}
                    <span className="font-semibold text-slate-900 dark:text-slate-100">Chia sẻ</span> ở thanh dưới cùng →{" "}
                    <span className="font-semibold text-slate-900 dark:text-slate-100">Thêm vào MH chính</span>.
                  </p>
                  <p>
                    <strong className="text-slate-900 dark:text-slate-100">Android (Chrome):</strong> Chọn biểu tượng{" "}
                    <span className="font-semibold text-slate-900 dark:text-slate-100">3 chấm (⋮)</span> →{" "}
                    <span className="font-semibold text-slate-900 dark:text-slate-100">Cài đặt ứng dụng</span>.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="mt-4 w-full rounded-sm bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 pb-6 border-b border-slate-200/80 dark:border-slate-800">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <BrandEmblem className="h-6 w-6 shrink-0" />
              <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                CLVL · danhcaulong.com
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Dự án cộng đồng phi thương mại (Beta) hỗ trợ tìm sân cầu lông, ghép lịch giao lưu và tạo mã VietQR chuyển khoản trực tiếp cho Chủ kèo.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Điều hướng
            </h4>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link href="/explore" className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors">
                  Tất cả kèo cầu lông
                </Link>
              </li>
              <li>
                <Link href="/?tab=map" className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors">
                  Bản đồ sân cầu lông
                </Link>
              </li>
              <li>
                <Link href="/sessions/create" className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors">
                  Đăng kèo tuyển thành viên
                </Link>
              </li>
              <li>
                <Link href="/my-sessions" className="text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors">
                  Quản lý kèo của tôi
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Nguyên tắc hoạt động
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="rounded-sm border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                <p className="font-semibold text-slate-900 dark:text-slate-100">Giao dịch trực tiếp (P2P)</p>
                <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                  Mã VietQR chuyển thẳng tới tài khoản Chủ kèo. Nền tảng không thu hộ và không giữ tiền của người dùng.
                </p>
              </div>
              <div className="rounded-sm border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                <p className="font-semibold text-slate-900 dark:text-slate-100">Điểm uy tín cộng đồng</p>
                <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                  Phân loại trình độ rõ ràng (Yếu, TB-, TB, TB+, Khá) cùng lịch sử tham gia minh bạch.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            © {new Date().getFullYear()} danhcaulong.com (CLVL) · Dự án cộng đồng (Beta)
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => openFeedback("feature")}
              className="inline-flex items-center gap-1.5 rounded-sm border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700 transition-colors"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Góp ý cho Admin</span>
            </button>
            <Link href="/terms" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
              Điều khoản sử dụng
            </Link>
            <Link href="/privacy" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
              Chính sách bảo mật
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
