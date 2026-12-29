import { Payment } from "../models/Payment.js";
import { Session } from "../models/Session.js";
import { User } from "../models/User.js";
import { Dispute } from "../models/Dispute.js";
import { AppError } from "../utils/AppError.js";
import { socketEvents } from "../utils/socketEvents.js";
import { createNotification } from "./notifications.service.js";
import { notifyWaitlistOnSlotOpen } from "./sessions.service.js";

const POPULAR_BANKS = [
  { bin: "970426", shortName: "MSB", name: "Ngân hàng Hàng Hải (MSB)", code: "MSB" },
  { bin: "970422", shortName: "MBBank", name: "Ngân hàng Quân Đội (MB)", code: "MB" },
  { bin: "970436", shortName: "Vietcombank", name: "Ngân hàng Ngoại Thương (VCB)", code: "VCB" },
  { bin: "970407", shortName: "Techcombank", name: "Ngân hàng Kỹ Thương (TCB)", code: "TCB" },
  { bin: "970415", shortName: "VietinBank", name: "Ngân hàng Công Thương (CTG)", code: "CTG" },
  { bin: "970418", shortName: "BIDV", name: "Ngân hàng Đầu tư & Phát triển (BIDV)", code: "BIDV" },
  { bin: "970432", shortName: "VPBank", name: "Ngân hàng Việt Nam Thịnh Vượng (VPB)", code: "VPB" },
  { bin: "970416", shortName: "ACB", name: "Ngân hàng Á Châu (ACB)", code: "ACB" },
  { bin: "970423", shortName: "TPBank", name: "Ngân hàng Tiên Phong (TPB)", code: "TPB" },
  { bin: "970405", shortName: "Agribank", name: "Ngân hàng Nông nghiệp (Agribank)", code: "VBA" },
  { bin: "970448", shortName: "OCB", name: "Ngân hàng Phương Đông (OCB)", code: "OCB" },
  { bin: "970443", shortName: "SHB", name: "Ngân hàng Sài Gòn - Hà Nội (SHB)", code: "SHB" },
  { bin: "970437", shortName: "HDBank", name: "Ngân hàng Phát triển TP.HCM (HDB)", code: "HDB" },
  { bin: "970403", shortName: "Sacombank", name: "Ngân hàng Sài Gòn Thương Tín (STB)", code: "STB" },
  { bin: "546034", shortName: "VIB", name: "Ngân hàng Quốc tế (VIB)", code: "VIB" },
];

export function getBanksList() {
  return POPULAR_BANKS;
}

function resolveBankBin(bankAccount = {}) {
  const idRaw = String(bankAccount.bankId || "").trim().toLowerCase();
  const nameRaw = String(bankAccount.bankName || "").trim().toLowerCase();

  const match = POPULAR_BANKS.find(
    (b) =>
      b.bin === bankAccount.bankId ||
      b.code.toLowerCase() === idRaw ||
      b.shortName.toLowerCase() === idRaw ||
      nameRaw.includes(b.shortName.toLowerCase()) ||
      nameRaw.includes(b.code.toLowerCase()),
  );

  return {
    bin: match?.bin || ( /^\d{6}$/.test(idRaw) ? idRaw : "970422" ),
    bankName: bankAccount.bankName || match?.name || "Ngân hàng thụ hưởng",
  };
}

function normalizeAccountHolder(raw) {
  return String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toUpperCase()
    .trim();
}

/**
 * Tạo thông tin mã VietQR P2P chuyển khoản TRỰC TIẾP tới tài khoản ngân hàng của Host.
 * Nền tảng chỉ hỗ trợ sinh mã QR tiện lợi, không thu hộ và không giữ tiền trung gian.
 */
export async function createDepositOrder({ sessionId, userId }) {
  const session = await Session.findById(sessionId).populate("host");
  if (!session) {
    throw new AppError("Không tìm thấy buổi chơi", 404);
  }

  if (session.status === "cancelled") {
    throw new AppError("Buổi chơi đã bị hủy", 400);
  }

  if (!session.depositRequired) {
    throw new AppError("Buổi chơi này không yêu cầu đặt cọc giữ chỗ.", 400);
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("Người dùng không tồn tại", 404);
  }

  const uidStr = String(userId);
  const participant = session.players.find(
    (p) => p.user.toString() === uidStr && p.status !== "left",
  );
  if (!participant) {
    throw new AppError("Bạn cần đăng ký tham gia buổi chơi trước khi tạo mã chuyển khoản", 400);
  }

  if (
    participant.paymentStatus === "escrow_held" ||
    participant.paymentStatus === "paid"
  ) {
    throw new AppError("Host đã xác nhận khoản cọc của bạn cho buổi chơi này", 400);
  }

  const isFemale = user.gender === "female";
  const userPrice =
    session.hasGenderPricing && isFemale
      ? session.priceFemale !== undefined
        ? session.priceFemale
        : session.price || 0
      : session.price || 0;
  const guestCount = participant.guestCount || 0;
  const slotsCount = 1 + guestCount;

  // Miễn phí nếu vé Nữ = 0đ và không dẫn thêm bạn
  if (session.hasGenderPricing && isFemale && userPrice === 0 && guestCount === 0) {
    participant.paymentStatus = "paid";
    participant.paidAmount = 0;
    if (participant.status === "pending") {
      participant.status = "joined";
      session.currentPlayersCount = (session.currentPlayersCount || 1) + slotsCount;
      if (session.currentPlayersCount >= session.maxPlayers) {
        session.status = "full";
      }
    }
    await session.save();

    await createNotification({
      recipient: session.host._id || session.host,
      actor: user._id,
      type: "session_joined",
      title: "Thành viên Nữ xác nhận giữ chỗ (Free 0đ)",
      message: `${user.name} (Nữ) đã xác nhận giữ chỗ miễn phí tại buổi chơi "${session.title}".`,
      session: session._id,
    });

    return {
      orderCode: `FREE-${Date.now().toString().slice(-6)}`,
      amount: 0,
      isFree: true,
      mode: "p2p_direct",
      transferContent: "Miễn phí vé Nữ",
      qrCodeUrl: "",
      checkoutUrl: "",
      bankInfo: null,
      cancelPolicyHours: session.cancelPolicyHours || 12,
      metadata: {
        isFree: true,
        reason: "Miễn phí thành viên Nữ theo chính sách buổi chơi",
      },
    };
  }

  // Bắt buộc dùng tài khoản ngân hàng của chính Host (P2P trực tiếp)
  const hostUser =
    session.host && typeof session.host === "object"
      ? session.host
      : await User.findById(session.host);

  const hostBank = hostUser?.bankAccount;
  if (!hostBank?.accountNumber?.trim()) {
    throw new AppError(
      "Chủ kèo (Host) chưa cập nhật số tài khoản ngân hàng nhận cọc trực tiếp. Vui lòng nhắn tin cho Host trong phòng chat hoặc thanh toán trực tiếp tại sân.",
      400,
    );
  }

  let perPersonDeposit =
    session.depositAmount && session.depositAmount > 0
      ? session.depositAmount
      : userPrice > 0
        ? Math.min(userPrice, 50000)
        : 50000;

  if (userPrice > 0 && perPersonDeposit > userPrice) {
    perPersonDeposit = userPrice;
  }

  const guestUnitDeposit =
    session.depositAmount && session.depositAmount > 0
      ? session.depositAmount
      : session.price && session.price > 0
        ? Math.min(session.price, 50000)
        : 50000;
  const selfDeposit =
    session.hasGenderPricing && isFemale && userPrice === 0
      ? 0
      : perPersonDeposit;
  const amount = selfDeposit + guestCount * guestUnitDeposit;

  // Tái sử dụng đơn pending chưa hoàn tất nếu có (tránh tạo rác nhiều mã trùng)
  const existingPending = await Payment.findOne({
    session: session._id,
    payer: user._id,
    status: "pending",
    paymentMethod: "vietqr_p2p",
  }).sort({ createdAt: -1 });

  const { bin: hostBankBin, bankName: resolvedBankName } = resolveBankBin(hostBank);
  const hostAccountNo = hostBank.accountNumber.trim();
  const hostAccountHolder = hostBank.accountHolder?.trim() || hostUser.name || "CHU KEO";
  const qrAccountName = normalizeAccountHolder(hostAccountHolder);

  const bankInfo = {
    bankName: resolvedBankName,
    accountNumber: hostAccountNo,
    accountHolder: hostAccountHolder,
    bin: hostBankBin,
  };

  if (existingPending && existingPending.amount === amount) {
    const refreshedQr = `https://img.vietqr.io/image/${hostBankBin}-${encodeURIComponent(
      hostAccountNo,
    )}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(
      existingPending.transferContent,
    )}&accountName=${encodeURIComponent(qrAccountName)}`;

    existingPending.qrCodeUrl = refreshedQr;
    await existingPending.save();

    return {
      payment: existingPending,
      orderCode: existingPending.orderCode,
      amount,
      mode: "p2p_direct",
      transferContent: existingPending.transferContent,
      qrCodeUrl: refreshedQr,
      checkoutUrl: "",
      bankInfo,
      hostName: hostUser.name || "Chủ kèo",
      cancelPolicyHours: session.cancelPolicyHours || 12,
      playerReportedPaid: Boolean(existingPending.metadata?.playerReportedPaidAt),
    };
  }

  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const numericCode = Number(`${Date.now().toString().slice(-6)}${randomSuffix}`);
  const orderCode = String(numericCode);
  const transferContent = `CLVL ${orderCode}`;

  const qrCodeUrl = `https://img.vietqr.io/image/${hostBankBin}-${encodeURIComponent(
    hostAccountNo,
  )}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(
    transferContent,
  )}&accountName=${encodeURIComponent(qrAccountName)}`;

  const payment = await Payment.create({
    orderCode,
    session: session._id,
    payer: user._id,
    receiver: hostUser._id,
    amount,
    type: "deposit",
    paymentMethod: "vietqr_p2p",
    gateway: "vietqr_p2p",
    status: "pending",
    transferContent,
    qrCodeUrl,
    payoutBankInfo: {
      bankId: hostBank.bankId || hostBankBin,
      bankName: resolvedBankName,
      accountNumber: hostAccountNo,
      accountHolder: hostAccountHolder,
    },
    metadata: {
      mode: "p2p_direct",
      sessionTitle: session.title,
      cancelPolicyHours: session.cancelPolicyHours || 12,
      hostName: hostUser.name || "Chủ kèo",
    },
  });

  participant.paymentStatus = "pending";
  await session.save();

  return {
    payment,
    orderCode,
    amount,
    mode: "p2p_direct",
    transferContent,
    qrCodeUrl,
    checkoutUrl: "",
    bankInfo,
    hostName: hostUser.name || "Chủ kèo",
    cancelPolicyHours: session.cancelPolicyHours || 12,
    playerReportedPaid: false,
  };
}

/**
 * Xác nhận chuyển khoản P2P:
 * - Nếu Người chơi (payer) gọi: Ghi nhận đã báo chuyển khoản và gửi thông báo để Host tự kiểm tra STK ngân hàng & duyệt slot.
 * - Nếu Chủ kèo (receiver) gọi: Host xác nhận đã nhận tiền trực tiếp vào STK của mình và duyệt slot chính thức.
 */
export async function confirmEscrowPayment({
  orderCode,
  userId,
  proofImage = "",
  bankTransactionId = "",
  io = null,
}) {
  const payment = await Payment.findOne({ orderCode });
  if (!payment) {
    throw new AppError("Không tìm thấy mã chuyển khoản", 404);
  }

  const uidStr = userId ? String(userId) : "";
  const isPayer = Boolean(uidStr && payment.payer.toString() === uidStr);
  const isHost = Boolean(uidStr && payment.receiver.toString() === uidStr);

  if (userId && !isPayer && !isHost) {
    throw new AppError("Bạn không có quyền thao tác với giao dịch này", 403);
  }

  if (payment.status === "completed" || payment.status === "escrow_held") {
    return {
      success: true,
      awaitingHostConfirm: false,
      payment,
      message: "Khoản chuyển khoản đã được Host xác nhận trước đó",
    };
  }

  const session = await Session.findById(payment.session);
  if (!session) {
    throw new AppError("Không tìm thấy buổi chơi", 404);
  }

  // Nhánh 1: Người chơi báo đã chuyển khoản trực tiếp sang STK của Host
  if (isPayer && !isHost) {
    if (proofImage) payment.proofImage = proofImage;
    if (bankTransactionId) payment.bankTransactionId = bankTransactionId;
    payment.metadata = {
      ...(payment.metadata || {}),
      playerReportedPaidAt: new Date().toISOString(),
      ...(bankTransactionId ? { reportedBankRef: bankTransactionId } : {}),
    };
    await payment.save();

    const payerUser = await User.findById(payment.payer).select("name").lean();
    const payerName = payerUser?.name || "Một thành viên";

    await createNotification({
      recipient: session.host,
      actor: payment.payer,
      type: "session_join_request",
      title: "Thành viên báo đã chuyển khoản cọc trực tiếp",
      message: `${payerName} báo đã chuyển ${payment.amount.toLocaleString()}đ (nội dung ${payment.transferContent}${bankTransactionId ? `, mã GD ${bankTransactionId}` : ""}) thẳng vào tài khoản của bạn cho buổi "${session.title}". Hãy kiểm tra app ngân hàng và bấm Duyệt để chốt slot!`,
      session: session._id,
    });

    if (io) {
      io.to(`session:${session._id}`).emit(socketEvents.sessionUpdated, {
        sessionId: session._id,
        action: "p2p_payment_reported",
      });
    }

    return {
      success: true,
      awaitingHostConfirm: true,
      payment,
      message:
        "Đã gửi thông báo tới Chủ kèo (Host). Vui lòng chờ Host kiểm tra tài khoản ngân hàng của mình và xác nhận duyệt slot!",
    };
  }

  // Nhánh 2: Host xác nhận đã thực nhận tiền trong tài khoản ngân hàng của Host
  payment.status = "completed";
  payment.paidAt = new Date();
  payment.escrowReleasedAt = new Date();
  if (proofImage) payment.proofImage = proofImage;
  if (bankTransactionId) payment.bankTransactionId = bankTransactionId;
  await payment.save();

  const participant = session.players.find(
    (p) => p.user.toString() === payment.payer.toString() && p.status !== "left",
  );
  if (participant) {
    participant.paymentStatus = "paid";
    participant.paidAmount = payment.amount;
    if (participant.status === "pending") {
      const slotsNeeded = 1 + (participant.guestCount || 0);
      participant.status = "joined";
      session.currentPlayersCount =
        (session.currentPlayersCount || 0) + slotsNeeded;
      if (session.currentPlayersCount >= session.maxPlayers) {
        session.status = "full";
      }
    }
  }

  session.totalEscrowHeld = (session.totalEscrowHeld || 0) + payment.amount;
  await session.save();

  await createNotification({
    recipient: payment.payer,
    actor: session.host,
    type: "session_join_approved",
    title: "Chủ kèo đã xác nhận nhận tiền cọc!",
    message: `Host đã xác nhận nhận được khoản chuyển khoản ${payment.amount.toLocaleString()}đ của bạn cho buổi "${session.title}". Slot của bạn đã được chốt chính thức!`,
    session: session._id,
  });

  if (io) {
    io.to(`session:${session._id}`).emit(socketEvents.paymentUpdated, {
      orderCode: payment.orderCode,
      sessionId: session._id,
      payerId: payment.payer,
      status: "completed",
      amount: payment.amount,
    });
    io.to(`session:${session._id}`).emit(socketEvents.sessionUpdated, {
      sessionId: session._id,
      action: "payment_confirmed",
    });
  }

  return {
    success: true,
    awaitingHostConfirm: false,
    payment,
    session,
    message: "Đã xác nhận nhận tiền cọc và duyệt slot cho thành viên!",
  };
}

export async function cancelBookingWithRefund({ sessionId, userId, reason = "" }) {
  const session = await Session.findById(sessionId);
  if (!session) {
    throw new AppError("Không tìm thấy buổi chơi", 404);
  }

  const uidStr = String(userId);
  const participant = session.players.find(
    (p) => p.user.toString() === uidStr && p.status !== "left",
  );
  if (!participant) {
    throw new AppError("Bạn không tham gia buổi chơi này", 400);
  }

  if (session.host.toString() === uidStr) {
    throw new AppError("Host không thể hủy tham gia, hãy chọn hủy toàn bộ buổi chơi", 400);
  }

  const policyHours = session.cancelPolicyHours || 12;
  const matchTime = new Date(session.datetime).getTime();
  const now = Date.now();
  const diffHours = (matchTime - now) / (1000 * 60 * 60);

  const payment = await Payment.findOne({
    session: session._id,
    payer: userId,
    status: { $in: ["escrow_held", "completed", "pending"] },
  }).sort({ createdAt: -1 });

  const wasPaid =
    participant.paymentStatus === "paid" ||
    participant.paymentStatus === "escrow_held" ||
    payment?.status === "completed" ||
    payment?.status === "escrow_held";

  const wasJoined = participant.status === "joined";
  const wasConfirmed = wasJoined || wasPaid;

  const isEligibleForFullRefund = !wasConfirmed || diffHours >= policyHours;

  if (isEligibleForFullRefund) {
    if (payment && wasPaid) {
      payment.status = "refunded";
      payment.refundedAt = new Date();
      payment.refundReason =
        reason || `Hủy trước ${policyHours}h (Đủ điều kiện đề nghị Host hoàn cọc P2P)`;
      await payment.save();
      session.totalEscrowHeld = Math.max(
        0,
        (session.totalEscrowHeld || 0) - payment.amount,
      );
      participant.paymentStatus = "refunded";

      await createNotification({
        recipient: userId,
        type: "system",
        title: "Hủy slot đúng hạn",
        message: `Bạn đã hủy slot "${session.title}" trước ${policyHours}h. Hãy nhắn trực tiếp cho Host trong phòng chat để Host chuyển hoàn lại ${payment.amount.toLocaleString()}đ nhé.`,
        session: session._id,
      });

      await createNotification({
        recipient: session.host,
        type: "system",
        title: "Thành viên hủy slot trước hạn — Cần hoàn cọc P2P",
        message: `Một thành viên đã hủy slot "${session.title}" trước hạn ${policyHours}h. Vui lòng liên hệ hoàn trả khoản cọc ${payment.amount.toLocaleString()}đ cho thành viên.`,
        session: session._id,
      });
    } else {
      if (payment && payment.status === "pending") {
        payment.status = "cancelled";
        await payment.save();
      }
      participant.paymentStatus = "unpaid";

      await createNotification({
        recipient: userId,
        type: "system",
        title: "Hủy tham gia thành công",
        message: `Bạn đã hủy đăng ký tham gia buổi chơi "${session.title}".`,
        session: session._id,
      });

      await createNotification({
        recipient: session.host,
        type: "system",
        title: "Thành viên hủy tham gia",
        message: `Một người chơi đã hủy tham gia buổi "${session.title}".`,
        session: session._id,
      });
    }

    participant.status = "left";
    participant.attendanceStatus = "cancelled_refund";
  } else {
    if (payment && wasPaid) {
      payment.status = "forfeited_to_host";
      payment.refundReason = `Hủy sát giờ (< ${policyHours}h) — Theo quy ước không hoàn cọc`;
      await payment.save();
      participant.paymentStatus = "forfeited";

      await createNotification({
        recipient: userId,
        type: "system",
        title: "Hủy slot sát giờ — Trừ 15 điểm uy tín",
        message: `Bạn hủy sát giờ (< ${policyHours}h) tại "${session.title}". Theo quy ước buổi chơi, khoản cọc trực tiếp cho Host sẽ không hoàn lại và tài khoản bị trừ 15 điểm uy tín.`,
        session: session._id,
      });

      await createNotification({
        recipient: session.host,
        type: "system",
        title: "Thành viên hủy sát giờ",
        message: `Một người chơi đã hủy sát giờ (< ${policyHours}h) tại "${session.title}".`,
        session: session._id,
      });
    } else {
      if (payment && payment.status === "pending") {
        payment.status = "cancelled";
        await payment.save();
      }
      participant.paymentStatus = "unpaid";

      await createNotification({
        recipient: userId,
        type: "system",
        title: "Hủy tham gia sát giờ — Trừ 15 điểm uy tín",
        message: `Bạn hủy tham gia sát giờ (< ${policyHours}h) gây ảnh hưởng tới buổi chơi và bị trừ 15 điểm uy tín.`,
        session: session._id,
      });

      await createNotification({
        recipient: session.host,
        type: "system",
        title: "Thành viên hủy tham gia sát giờ",
        message: `Một người chơi đã hủy tham gia sát giờ (< ${policyHours}h) tại "${session.title}".`,
        session: session._id,
      });
    }

    await User.findByIdAndUpdate(userId, {
      $inc: { reputation: -15 },
    });

    participant.status = "left";
    participant.attendanceStatus = "no_show";
  }

  const slotsFreed = 1 + (participant.guestCount || 0);
  if (wasJoined) {
    session.currentPlayersCount = Math.max(
      1,
      (session.currentPlayersCount || 1) - slotsFreed,
    );
  }
  if (session.status === "full" && session.currentPlayersCount < session.maxPlayers) {
    session.status = "open";
  }
  await session.save();

  if (wasJoined && session.status === "open" && session.waitlist?.length > 0) {
    await notifyWaitlistOnSlotOpen(session, slotsFreed);
  }

  return {
    success: true,
    isFullRefund: isEligibleForFullRefund,
    diffHours: Math.round(diffHours * 10) / 10,
    policyHours,
    refundAmount: isEligibleForFullRefund && wasPaid && payment ? payment.amount : 0,
    penaltyApplied: !isEligibleForFullRefund,
    hadDeposit: Boolean(wasPaid && payment),
  };
}

export async function checkInPlayer({ sessionId, userId, checkInCode }) {
  const session = await Session.findById(sessionId);
  if (!session) {
    throw new AppError("Không tìm thấy buổi chơi", 404);
  }

  if (!checkInCode || session.checkInCode?.trim() !== checkInCode.trim()) {
    throw new AppError("Mã Check-in không chính xác. Vui lòng xem mã từ Host tại sân!", 400);
  }

  const uidStr = String(userId);
  const participant = session.players.find(
    (p) => p.user.toString() === uidStr && p.status !== "left",
  );
  if (!participant) {
    throw new AppError("Bạn không có trong danh sách thành viên của buổi chơi", 400);
  }

  if (participant.attendanceStatus === "attended") {
    return { success: true, message: "Bạn đã check-in trước đó", session };
  }

  participant.attendanceStatus = "attended";
  participant.checkInAt = new Date();
  await session.save();

  const user = await User.findById(userId);

  await createNotification({
    recipient: session.host,
    type: "system",
    title: "Thành viên đã check-in tại sân",
    message: `${user?.name || "Người chơi"} đã check-in thành công tại sân.`,
    session: session._id,
  });

  return { success: true, message: "Check-in thành công! Chúc bạn có buổi chơi vui vẻ.", session };
}

export async function markPlayerNoShow({ sessionId, hostId, targetUserId }) {
  const session = await Session.findById(sessionId);
  if (!session) {
    throw new AppError("Không tìm thấy buổi chơi", 404);
  }

  if (session.host.toString() !== hostId) {
    throw new AppError("Chỉ Host mới có quyền báo cáo thành viên vắng mặt", 403);
  }

  const participant = session.players.find(
    (p) => p.user.toString() === targetUserId && p.status !== "left",
  );
  if (!participant) {
    throw new AppError("Người chơi không tồn tại trong buổi chơi này", 404);
  }

  participant.attendanceStatus = "no_show";
  participant.paymentStatus = "forfeited";

  const payment = await Payment.findOne({
    session: session._id,
    payer: targetUserId,
    status: { $in: ["escrow_held", "completed"] },
  });
  if (payment) {
    payment.status = "forfeited_to_host";
    payment.refundReason = "Host báo cáo vắng mặt không lý do (No-show)";
    await payment.save();
  }

  await User.findByIdAndUpdate(targetUserId, {
    $inc: { reputation: -25 },
  });

  await session.save();

  await createNotification({
    recipient: targetUserId,
    type: "system",
    title: "Cảnh báo: Báo cáo vắng mặt (No-show)",
    message: `Bạn bị Host báo cáo vắng mặt không lý do tại "${session.title}" và bị trừ 25 điểm uy tín.`,
    session: session._id,
  });

  return { success: true, message: "Đã đánh dấu người chơi vắng mặt thành công", session };
}

export async function reportDispute({
  sessionId,
  reporterId,
  type,
  reason,
  evidenceImages = [],
}) {
  const session = await Session.findById(sessionId);
  if (!session) {
    throw new AppError("Không tìm thấy buổi chơi", 404);
  }

  const reportedUser = session.host._id || session.host;

  const dispute = await Dispute.create({
    session: session._id,
    reporter: reporterId,
    reportedUser,
    type,
    reason,
    evidenceImages,
    status: "pending",
  });

  session.escrowStatus = "disputed";
  await session.save();

  await createNotification({
    recipient: session.host,
    type: "system",
    title: "Buổi chơi có báo cáo vi phạm đang được xem xét",
    message: `Một thành viên đã gửi báo cáo về buổi chơi "${session.title}". Quản trị viên sẽ xem xét đánh giá uy tín tài khoản.`,
    session: session._id,
  });

  return {
    success: true,
    message:
      "Báo cáo của bạn đã được tiếp nhận để quản trị viên xác minh và xử lý uy tín tài khoản. Lưu ý: Giao dịch chuyển khoản là trực tiếp (P2P) giữa bạn và Chủ kèo.",
    dispute,
  };
}

export async function getPaymentByOrderCode(orderCode) {
  const payment = await Payment.findOne({ orderCode })
    .populate("payer", "name email avatar reputation")
    .populate("receiver", "name email avatar bankAccount")
    .populate(
      "session",
      "title datetime venueName district city totalEscrowHeld escrowStatus checkInCode cancelPolicyHours",
    );

  if (!payment) {
    throw new AppError("Không tìm thấy giao dịch", 404);
  }

  return payment;
}

/**
 * Vô hiệu hóa cơ chế thu hộ qua webhook trung gian (nền tảng chỉ dùng VietQR P2P trực tiếp tới Host).
 */
export async function handlePaymentWebhook() {
  return {
    success: false,
    message:
      "Nền tảng hoạt động theo cơ chế VietQR P2P chuyển khoản trực tiếp tới Chủ kèo (Host) và không thu giữ tiền trung gian.",
  };
}

/**
 * Host đánh dấu hoàn tất buổi chơi (tiền P2P đã chuyển trực tiếp vào tài khoản Host).
 */
export async function releasePayoutToHost({ sessionId, hostId, io = null }) {
  const session = await Session.findById(sessionId);
  if (!session) {
    throw new AppError("Không tìm thấy buổi chơi", 404);
  }

  if (session.host.toString() !== hostId.toString()) {
    throw new AppError("Chỉ Host của buổi chơi mới có thể xác nhận hoàn tất buổi chơi", 403);
  }

  if (session.escrowStatus === "disputed") {
    throw new AppError("Buổi chơi đang có báo cáo vi phạm đang được xem xét!", 400);
  }

  if (session.status === "completed") {
    return {
      success: true,
      message: "Buổi chơi đã được đánh dấu hoàn tất trước đó",
      session,
    };
  }

  session.escrowStatus = "paid_out";
  session.status = "completed";
  await session.save();

  await User.findByIdAndUpdate(hostId, {
    $inc: { hostedMatchesCount: 1, reputation: 3 },
  });

  await Payment.updateMany(
    { session: session._id, status: { $in: ["escrow_held", "forfeited_to_host"] } },
    { $set: { status: "completed", escrowReleasedAt: new Date() } },
  );

  await createNotification({
    recipient: hostId,
    type: "system",
    title: "Đã hoàn tất buổi chơi!",
    message: `Buổi chơi "${session.title}" đã được đánh dấu hoàn tất. Bạn được cộng +3 điểm uy tín Host!`,
    session: session._id,
  });

  if (io) {
    io.to(`session:${session._id}`).emit(socketEvents.sessionUpdated, {
      sessionId: session._id,
      action: "session_completed",
    });
  }

  return {
    success: true,
    message: "Đã đánh dấu hoàn tất buổi chơi thành công (+3 điểm uy tín Host)!",
    totalEscrowHeld: session.totalEscrowHeld || 0,
    session,
  };
}

export async function getSessionPayments(sessionId) {
  const payments = await Payment.find({ session: sessionId })
    .populate("payer", "name avatar reputation")
    .sort({ createdAt: -1 });

  return payments;
}

export async function getMyPayments(userId) {
  const payments = await Payment.find({
    $or: [{ payer: userId }, { receiver: userId }],
  })
    .populate("session", "title datetime venueName district city status coverImage")
    .populate("payer", "name avatar email phone")
    .populate("receiver", "name avatar email phone")
    .sort({ createdAt: -1 })
    .limit(50);

  return payments;
}
