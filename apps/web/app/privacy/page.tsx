import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock, ShieldCheck, Trash2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Chính Sách Bảo Mật & Bảo Vệ Dữ Liệu Cá Nhân",
  description:
    "Chính sách thu thập, sử dụng, bảo mật và quyền yêu cầu xóa dữ liệu cá nhân tại Đánh Cầu Lông (CLVL).",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-20 animate-fadeUp">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-emerald-700 dark:text-slate-400 dark:hover:text-emerald-400 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại Trang chủ</span>
        </Link>
        <span className="rounded-sm bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300">
          Bảo vệ dữ liệu cá nhân
        </span>
      </div>

      <article className="rounded-sm border border-slate-300/90 bg-white p-6 sm:p-8 space-y-6 dark:border-slate-700/90 dark:bg-slate-900">
        <header className="border-b border-slate-100 dark:border-slate-800 pb-5 space-y-2">
          <div className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <Lock className="h-5 w-5" />
            <span className="text-xs font-extrabold uppercase tracking-wider">
              Chính Sách Bảo Mật
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            Chính Sách Bảo Mật &amp; Bảo Vệ Dữ Liệu Cá Nhân
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cập nhật lần cuối: Tháng 12/2026 · Tuân thủ nguyên tắc bảo vệ dữ liệu cá nhân theo Luật số 91/2025/QH15.
          </p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            1. Các dữ liệu cá nhân được thu thập
          </h2>
          <p>
            Chúng tôi chỉ thu thập những thông tin tối thiểu do bạn tự nguyện cung cấp để vận hành tính năng ghép lịch cầu lông:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Thông tin tài khoản cơ bản:</strong> Tên hiển thị, địa chỉ email, ảnh đại diện (tùy chọn), giới tính, trình độ chơi cầu lông và khu vực quận/tỉnh thường chơi.
            </li>
            <li>
              <strong>Số điện thoại (tùy chọn):</strong> Chỉ dùng khi bạn chủ động cung cấp để hỗ trợ liên hệ ghép kèo.
            </li>
            <li>
              <strong>Thông tin tài khoản ngân hàng của Chủ kèo (tùy chọn):</strong> Chỉ được lưu khi Chủ kèo tự nguyện nhập để sinh mã VietQR chuyển khoản trực tiếp (P2P) cho thành viên tham gia buổi chơi của mình.
            </li>
            <li>
              <strong>Vị trí GPS (tùy chọn):</strong> Chỉ được trình duyệt đọc tạm thời khi bạn bấm nút <em>&ldquo;Gần tôi&rdquo;</em> hoặc <em>&ldquo;Đo khoảng cách&rdquo;</em> để tính khoảng cách tới sân; hệ thống <strong>không lưu trữ lịch sử định vị GPS</strong> của bạn trên máy chủ.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            2. Mục đích sử dụng &amp; Cam kết không mua bán dữ liệu
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Hiển thị hồ sơ chơi cầu lông phù hợp với kèo bạn đăng ký tham gia và thông báo lịch đánh.</li>
            <li>Ghi nhận điểm uy tín cộng đồng và hỗ trợ phòng chat giữa các thành viên trong cùng buổi chơi.</li>
            <li>
              <strong>Cam kết tuyệt đối:</strong> Chúng tôi <strong>không bán, cho thuê hoặc chia sẻ trái phép</strong> dữ liệu cá nhân của bạn cho bất kỳ bên thứ ba nào vì mục đích thương mại hay quảng cáo.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            3. Quyền của chủ thể dữ liệu &amp; Cách tự xóa tài khoản
          </h2>
          <p>
            Bạn có toàn quyền xem, chỉnh sửa, rút lại sự đồng ý hoặc yêu cầu xóa dữ liệu cá nhân của mình bất cứ lúc nào:
          </p>
          <div className="rounded-sm border border-slate-300 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 flex items-start gap-3">
            <Trash2 className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Tự xóa tài khoản &amp; ẩn danh hóa dữ liệu ngay lập tức:</p>
              <p>
                Truy cập{" "}
                <Link href="/settings" className="font-bold underline">
                  Hồ sơ cá nhân → Sửa hồ sơ &amp; Cài đặt
                </Link>
                , kéo xuống mục <strong>&ldquo;Xóa tài khoản &amp; dữ liệu cá nhân&rdquo;</strong>. Ngay sau khi xác nhận, hệ thống sẽ vô hiệu hóa tài khoản và xóa sạch email, số điện thoại, ảnh đại diện, lời giới thiệu và thông tin tài khoản ngân hàng của bạn.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            4. Biện pháp bảo mật &amp; Lưu trữ
          </h2>
          <p>
            Mật khẩu người dùng được mã hóa một chiều (bcrypt), phiên đăng nhập được bảo vệ bằng JWT và kết nối truyền tải qua giao thức bảo mật HTTPS. Hệ thống không yêu cầu người dùng tải lên hình ảnh căn cước công dân (CCCD) hay giấy tờ tùy thân.
          </p>
        </section>

        <footer className="border-t border-slate-100 dark:border-slate-800 pt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>
              Xem thêm:{" "}
              <Link
                href="/terms"
                className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                Điều khoản Sử dụng &amp; Miễn trừ trách nhiệm
              </Link>
            </span>
          </div>
          <span>Yêu cầu hỗ trợ dữ liệu: support@danhcaulong.com</span>
        </footer>
      </article>
    </div>
  );
}
