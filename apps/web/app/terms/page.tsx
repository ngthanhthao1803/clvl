import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText, ShieldCheck, AlertTriangle } from "lucide-react";

export const metadata: Metadata = {
  title: "Điều Khoản Sử Dụng & Miễn Trừ Trách Nhiệm",
  description:
    "Điều khoản sử dụng, quy ước cộng đồng và miễn trừ trách nhiệm giao dịch P2P của nền tảng cộng đồng Đánh Cầu Lông (CLVL).",
};

export default function TermsPage() {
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
          Phiên bản cộng đồng (Beta)
        </span>
      </div>

      <article className="rounded-sm border border-slate-300/90 bg-white p-6 sm:p-8 space-y-6 dark:border-slate-700/90 dark:bg-slate-900">
        <header className="border-b border-slate-100 dark:border-slate-800 pb-5 space-y-2">
          <div className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <FileText className="h-5 w-5" />
            <span className="text-xs font-extrabold uppercase tracking-wider">
              Điều Khoản Sử Dụng
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            Điều Khoản Sử Dụng &amp; Miễn Trừ Trách Nhiệm
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cập nhật lần cuối: Tháng 12/2026 · Áp dụng cho website danhcaulong.com (CLVL).
          </p>
        </header>

        {/* Highlight Disclaimer */}
        <div className="rounded-sm border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">
              Tuyên bố về vai trò nền tảng &amp; giao dịch tài chính (P2P):
            </p>
            <p>
              <strong>danhcaulong.com (CLVL)</strong> là dự án cộng đồng phi thương mại (giai đoạn thử nghiệm Beta) cung cấp công cụ tra cứu sân cầu lông và ghép lịch giao lưu thể thao.{" "}
              <strong>
                Nền tảng không cung cấp dịch vụ trung gian thanh toán, không thu hộ, không chi hộ và không giữ tiền ký quỹ (Escrow) của người dùng.
              </strong>
            </p>
          </div>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            1. Bản chất dịch vụ &amp; phạm vi sử dụng
          </h2>
          <p>
            Nền tảng cung cấp công cụ giúp các nhóm chơi cầu lông phong trào tự đăng lịch giao lưu, theo dõi số lượng người tham gia, điểm danh tại sân và tìm kiếm địa điểm sân cầu lông. Mọi hoạt động giao lưu ngoài đời thực là sự tự nguyện giữa các thành viên.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            2. Giao dịch chia tiền sân &amp; đặt cọc trực tiếp (VietQR P2P)
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              Tính năng tạo mã VietQR (nếu Chủ kèo kích hoạt) chỉ là công cụ tiện ích hỗ trợ định dạng thông tin chuyển khoản <strong>trực tiếp từ Người chơi sang tài khoản ngân hàng của Chủ kèo (Host)</strong>.
            </li>
            <li>
              Nền tảng không can thiệp vào dòng tiền, không nhận tiền hộ, không giữ cọc và không có thẩm quyền tự ý trích tiền hay hoàn tiền thay cho các bên.
            </li>
            <li>
              Người chơi cần tự kiểm tra thông tin, điểm uy tín của Chủ kèo trước khi chuyển khoản. Mọi thỏa thuận hoàn tiền khi hủy slot hoặc tranh chấp tài chính (nếu phát sinh) được giải quyết trực tiếp giữa Người chơi và Chủ kèo theo quy định pháp luật dân sự.
            </li>
            <li>
              Hệ thống điểm uy tín và chức năng báo cáo vi phạm chỉ nhằm mục đích cảnh báo cộng đồng và xử lý tài khoản vi phạm nội quy (như khóa/hạn chế tài khoản đăng kèo ảo).
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            3. Quy tắc ứng xử cộng đồng
          </h2>
          <p>Người dùng cam kết không sử dụng nền tảng cho các hành vi sau:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Đăng thông tin kèo giả mạo, lừa đảo chiếm đoạt tài sản hoặc mạo danh chủ sân/người khác.</li>
            <li>Sử dụng phòng chat để phát tán nội dung trái pháp luật Việt Nam, xúc phạm danh dự nhân phẩm, spam, cá độ hoặc quảng cáo trái phép.</li>
            <li>Cố ý bùng kèo nhiều lần gây ảnh hưởng tới các thành viên khác.</li>
          </ul>
          <p>
            Ban quản trị có quyền ẩn/xóa nội dung vi phạm hoặc tạm khóa, xóa vĩnh viễn tài khoản vi phạm mà không cần báo trước.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            4. Thông tin sân cầu lông &amp; yêu cầu chỉnh sửa/gỡ bỏ
          </h2>
          <p>
            Danh mục tên và vị trí sân cầu lông trên bản đồ được tổng hợp nhằm phục vụ nhu cầu tra cứu địa điểm chơi thể thao của cộng đồng. Nếu bạn là chủ sân hoặc đại diện hợp pháp và muốn cập nhật, bổ sung hoặc yêu cầu gỡ bỏ thông tin sân của mình khỏi hệ thống, vui lòng gửi yêu cầu qua nút{" "}
            <strong>&ldquo;Báo sai thông tin / Yêu cầu gỡ bỏ&rdquo;</strong> tại trang chi tiết sân hoặc liên hệ email quản trị để được xử lý trong vòng 48 giờ.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            5. Miễn trừ trách nhiệm về an toàn thể thao
          </h2>
          <p>
            Người chơi tự chịu trách nhiệm về tình trạng sức khỏe cá nhân, bảo quản tài sản riêng và tuân thủ nội quy của từng sân cầu lông khi tham gia thi đấu/giao lưu thực tế.
          </p>
        </section>

        <footer className="border-t border-slate-100 dark:border-slate-800 pt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>
              Xem thêm:{" "}
              <Link
                href="/privacy"
                className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                Chính sách Bảo mật &amp; Dữ liệu cá nhân
              </Link>
            </span>
          </div>
          <span>Liên hệ quản trị: support@danhcaulong.com</span>
        </footer>
      </article>
    </div>
  );
}
