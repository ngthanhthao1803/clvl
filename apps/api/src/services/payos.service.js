/**
 * Cổng thanh toán trung gian (PayOS) đã được vô hiệu hóa.
 * Nền tảng hiện hoạt động theo mô hình VietQR P2P trực tiếp tới tài khoản Chủ kèo (Host),
 * không thu hộ, không chi hộ và không giữ tiền của người dùng.
 */

export function isPayOSEnabled() {
  return false;
}

export function getPayOSInstance() {
  return null;
}

export async function createPayOSPaymentLink() {
  throw new Error(
    "Chức năng thu hộ trung gian đã tắt. Hệ thống sử dụng VietQR P2P chuyển trực tiếp tới Chủ kèo.",
  );
}

export async function getPayOSPaymentStatus() {
  return null;
}

export async function verifyPayOSWebhook() {
  return null;
}
