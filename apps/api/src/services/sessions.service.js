import mongoose from "mongoose";
import { Session } from "../models/Session.js";
import { Venue } from "../models/Venue.js";
import { Payment } from "../models/Payment.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { createNotification } from "./notifications.service.js";
import { getFallbackCourts } from "./venues.service.js";

const DEFAULT_SESSION_COVER = "/images/covers/badminton.jpg";

const LEGACY_PRESET_URLS = new Set([
  "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1521537634581-0dced2fed2a8?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1613918108466-292b78a8ef95?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80",
]);

function normalizeCoverImage(rawUrl) {
  if (rawUrl && typeof rawUrl === "string") {
    const trimmed = rawUrl.trim();
    if (trimmed.length > 0 && !LEGACY_PRESET_URLS.has(trimmed)) {
      return trimmed;
    }
  }
  return DEFAULT_SESSION_COVER;
}

async function populateSession(sessionQuery) {
  return sessionQuery
    .populate("host venue players.user")
    .lean({ virtuals: true });
}

function sanitizeSessionForViewer(session, viewer = null) {
  if (!session) return session;
  const viewerId = viewer?.sub || viewer?.id;
  const isAdmin = viewer?.role === "admin" || viewer?.role === "superadmin";
  const hostId =
    session.host?._id?.toString?.() ||
    session.host?.id ||
    session.host?.toString?.();
  const isHost = Boolean(viewerId && hostId && String(viewerId) === String(hostId));
  const isParticipant = Boolean(
    viewerId &&
      Array.isArray(session.players) &&
      session.players.some(
        (p) =>
          String(p.user?._id || p.user?.id || p.user) === String(viewerId) &&
          p.status !== "left" &&
          p.status !== "rejected",
      ),
  );
  const waitlistArr = Array.isArray(session.waitlist) ? session.waitlist : [];
  const isOnWaitlist = Boolean(
    viewerId &&
      waitlistArr.some(
        (w) => String(w.user?._id || w.user?.id || w.user) === String(viewerId),
      ),
  );

  const resolvedCover = normalizeCoverImage(
    session.coverImage || session.imageUrl,
  );
  const copy = {
    ...session,
    coverImage: resolvedCover,
    imageUrl: resolvedCover,
    waitlistCount: waitlistArr.length,
    isOnWaitlist,
    hasContactPhone: Boolean(session.contactPhone && String(session.contactPhone).trim()),
  };

  if (!isHost && !isAdmin) {
    delete copy.checkInCode;
    delete copy.waitlist;
  }
  if (!isHost && !isAdmin && !isParticipant) {
    delete copy.contactPhone;
  }
  return copy;
}

export async function notifyWaitlistOnSlotOpen(session, slotsFreed = 1) {
  const waitlistArr = Array.isArray(session.waitlist) ? session.waitlist : [];
  if (waitlistArr.length === 0) return;

  const uniqueUserIds = Array.from(
    new Set(
      waitlistArr
        .map((w) => String(w.user?._id || w.user || ""))
        .filter(Boolean),
    ),
  );

  await Promise.all(
    uniqueUserIds.map((uid) =>
      createNotification({
        recipient: uid,
        type: "system",
        title: "Kèo trong danh sách chờ vừa có chỗ trống",
        message: `Buổi chơi "${session.title}" tại ${session.venueName} vừa trống ${slotsFreed} chỗ (${session.currentPlayersCount}/${session.maxPlayers}). Đăng ký ngay trước khi hết chỗ!`,
        session: session._id,
      }).catch(() => {}),
    ),
  );
}

export async function handleSessionCancellationRefunds(session, cancelReason = "") {
  const heldPayments = await Payment.find({
    session: session._id,
    status: { $in: ["escrow_held", "completed", "pending"] },
  });

  if (heldPayments.length > 0) {
    for (const payment of heldPayments) {
      if (payment.status === "escrow_held" || payment.status === "completed") {
        payment.status = "refunded";
        payment.refundedAt = new Date();
        payment.refundReason =
          cancelReason || "Buổi chơi đã bị hủy — Vui lòng liên hệ Host hoàn tiền P2P";
        await payment.save();

        await createNotification({
          recipient: payment.payer,
          type: "system",
          title: "Buổi chơi đã bị hủy — Lưu ý hoàn cọc P2P",
          message: `Buổi chơi "${session.title}" đã bị hủy. Nếu bạn đã chuyển khoản cọc ${payment.amount.toLocaleString()}đ trực tiếp cho Host, vui lòng liên hệ Host trong phòng chat để nhận hoàn trả.`,
          session: session._id,
        });
      } else if (payment.status === "pending") {
        payment.status = "cancelled";
        await payment.save();
      }
    }

    for (const player of session.players) {
      if (player.paymentStatus === "escrow_held" || player.paymentStatus === "paid") {
        player.paymentStatus = "refunded";
        player.attendanceStatus = "cancelled_refund";
      }
    }

    session.totalEscrowHeld = 0;
    session.escrowStatus = "none";
  }
}

function syncSessionStatus(session) {
  if (session.status === "cancelled" || session.status === "completed") {
    return session;
  }

  session.status =
    session.currentPlayersCount >= session.maxPlayers ? "full" : "open";
  return session;
}

export async function listSessions(filters = {}, viewer = null) {
  const query = {};

  if (filters.host) query.host = filters.host;
  if (filters.city) query.city = filters.city;
  if (filters.district) query.district = filters.district;
  if (filters.skillLevel) {
    query.skillRequirements = { $in: [filters.skillLevel] };
  }
  if (filters.matchType) query.matchType = filters.matchType;
  if (filters.status) query.status = filters.status;

  if (filters.participant) {
    query.$or = [
      { host: filters.participant },
      {
        "players.user": filters.participant,
        "players.status": { $nin: ["left", "rejected"] },
      },
    ];
  } else if (filters.player) {
    query["players.user"] = filters.player;
    query["players.status"] = { $nin: ["left", "rejected"] };
  }

  if (filters.search) {
    const reg = new RegExp(filters.search.trim(), "i");
    const searchCondition = [
      { title: reg },
      { venueName: reg },
      { district: reg },
    ];
    if (query.$or) {
      query.$and = [{ $or: query.$or }, { $or: searchCondition }];
      delete query.$or;
    } else {
      query.$or = searchCondition;
    }
  }

  const sessions = await populateSession(
    Session.find(query).sort({ datetime: 1, createdAt: -1 }).limit(100),
  );

  return Array.isArray(sessions)
    ? sessions.map((s) => sanitizeSessionForViewer(s, viewer))
    : sessions;
}

export async function createSession(hostId, payload) {
  const normalizedSkills =
    payload.skillRequirements ??
    (payload.skillRequirement ? [payload.skillRequirement] : undefined);
  const checkInCode =
    payload.checkInCode ||
    Math.floor(100000 + Math.random() * 900000).toString();
  const depositRequired = Boolean(payload.depositRequired ?? false);
  const depositAmount = !depositRequired
    ? 0
    : payload.depositAmount !== undefined
      ? Number(payload.depositAmount) || 0
      : payload.price && payload.price > 0
        ? Math.min(payload.price, 50000)
        : 50000;
  const coverImage = normalizeCoverImage(
    payload.coverImage ?? payload.imageUrl ?? "",
  );
  const courtNumber =
    typeof payload.courtNumber === "string" ? payload.courtNumber.trim() : "";
  const duration = payload.duration ? Number(payload.duration) || 120 : 120;
  const shuttlecock =
    typeof payload.shuttlecock === "string" ? payload.shuttlecock.trim() : "";
  const contactPhone =
    typeof payload.contactPhone === "string" ? payload.contactPhone.trim() : "";

  let geoFields = {};
  if (
    typeof payload.latitude === "number" &&
    !Number.isNaN(payload.latitude) &&
    typeof payload.longitude === "number" &&
    !Number.isNaN(payload.longitude)
  ) {
    geoFields = {
      latitude: payload.latitude,
      longitude: payload.longitude,
      location: {
        type: "Point",
        coordinates: [payload.longitude, payload.latitude],
      },
      ...(payload.googleMapsUrl ? { googleMapsUrl: payload.googleMapsUrl } : {}),
    };
  }

  const venueIdToLook = payload.venueId || payload.venue;
  const validVenueObjectId =
    venueIdToLook && mongoose.Types.ObjectId.isValid(venueIdToLook)
      ? venueIdToLook
      : undefined;

  if (!geoFields.latitude && validVenueObjectId) {
    try {
      const vDoc = await Venue.findById(validVenueObjectId).lean();
      if (vDoc?.latitude && vDoc?.longitude) {
        geoFields = {
          latitude: vDoc.latitude,
          longitude: vDoc.longitude,
          location: vDoc.location,
          googleMapsUrl: vDoc.googleMapsUrl,
        };
      }
    } catch {}
  }
  if (!geoFields.latitude && payload.venueName) {
    try {
      const vDoc = await Venue.findOne({ name: payload.venueName }).lean();
      if (vDoc?.latitude && vDoc?.longitude) {
        geoFields = {
          latitude: vDoc.latitude,
          longitude: vDoc.longitude,
          location: vDoc.location,
          googleMapsUrl: vDoc.googleMapsUrl,
        };
      }
    } catch {}
  }
  if (!geoFields.latitude && (venueIdToLook || payload.venueName)) {
    try {
      const fallbackCourts = await getFallbackCourts();
      const found = fallbackCourts.find(
        (c) =>
          (venueIdToLook && String(c.id) === String(venueIdToLook)) ||
          (payload.venueName &&
            c.name.toLowerCase() === String(payload.venueName).trim().toLowerCase()),
      );
      if (found?.latitude && found?.longitude) {
        geoFields = {
          latitude: found.latitude,
          longitude: found.longitude,
          location: {
            type: "Point",
            coordinates: [found.longitude, found.latitude],
          },
          googleMapsUrl: found.googleMapsUrl,
        };
      }
    } catch {}
  }

  const session = await Session.create({
    ...payload,
    ...geoFields,
    ...(normalizedSkills ? { skillRequirements: normalizedSkills } : {}),
    venue: validVenueObjectId,
    host: hostId,
    datetime: new Date(payload.datetime),
    checkInCode,
    depositAmount,
    depositRequired,
    cancelPolicyHours: payload.cancelPolicyHours ?? 12,
    courtNumber,
    duration,
    shuttlecock,
    contactPhone,
    coverImage,
    imageUrl: coverImage,
    players: [
      {
        user: hostId,
        status: "host",
        paymentStatus: "paid",
        attendanceStatus: "attended",
      },
    ],
    currentPlayersCount: 1,
  });

  return populateSession(Session.findById(session._id));
}

export async function updateSession(sessionId, hostId, updates) {
  let session = null;
  if (mongoose.Types.ObjectId.isValid(sessionId)) {
    session = await Session.findById(sessionId);
  }
  if (!session) {
    session = await Session.findOne({ slug: sessionId });
  }

  if (!session) {
    throw new AppError("Session not found", 404);
  }

  if (session.host.toString() !== hostId.toString()) {
    throw new AppError("Only the host can update the session", 403);
  }

  if (updates.datetime) {
    session.datetime = new Date(updates.datetime);
  }

  const directFields = [
    "title",
    "venueName",
    "district",
    "city",
    "skillRequirements",
    "maxPlayers",
    "matchType",
    "price",
    "hasGenderPricing",
    "priceFemale",
    "notes",
    "courtNumber",
    "duration",
    "shuttlecock",
    "contactPhone",
    "isPrivate",
    "chatEnabled",
    "depositRequired",
    "depositAmount",
    "cancelPolicyHours",
    "coverImage",
    "imageUrl",
    "latitude",
    "longitude",
    "googleMapsUrl",
  ];

  for (const field of directFields) {
    if (updates[field] !== undefined) {
      session[field] = updates[field];
    }
  }

  if (
    typeof session.latitude === "number" &&
    !Number.isNaN(session.latitude) &&
    typeof session.longitude === "number" &&
    !Number.isNaN(session.longitude)
  ) {
    session.location = {
      type: "Point",
      coordinates: [session.longitude, session.latitude],
    };
  }

  if (updates.coverImage !== undefined) {
    const val = normalizeCoverImage(updates.coverImage);
    session.coverImage = val;
    session.imageUrl = val;
  } else if (updates.imageUrl !== undefined) {
    const val = normalizeCoverImage(updates.imageUrl);
    session.coverImage = val;
    session.imageUrl = val;
  }

  if (updates.skillRequirement !== undefined) {
    session.skillRequirements = [updates.skillRequirement];
  }

  if (updates.venueId !== undefined) {
    session.venue =
      updates.venueId && mongoose.Types.ObjectId.isValid(updates.venueId)
        ? updates.venueId
        : undefined;
  }

  session.currentPlayersCount = Math.min(
    session.currentPlayersCount,
    session.maxPlayers,
  );
  syncSessionStatus(session);
  await session.save();

  return populateSession(Session.findById(session._id));
}

export async function cancelSession(sessionId, hostId) {
  let session = null;
  if (mongoose.Types.ObjectId.isValid(sessionId)) {
    session = await Session.findById(sessionId);
  }
  if (!session) {
    session = await Session.findOne({ slug: sessionId });
  }

  if (!session) {
    throw new AppError("Session not found", 404);
  }

  if (session.host.toString() !== hostId.toString()) {
    throw new AppError("Only the host can cancel the session", 403);
  }

  session.status = "cancelled";
  await handleSessionCancellationRefunds(session, "Host đã hủy buổi chơi");
  await session.save();

  return populateSession(Session.findById(session._id));
}

export async function getSessionById(sessionId, viewer = null) {
  // Validate ObjectId to avoid Mongoose CastError for invalid ids
  if (
    !Session.db ||
    !Session.db.base ||
    !Session.db.base.Types ||
    !Session.db.base.Types.ObjectId
  ) {
    // Fallback: if ObjectId helper isn't available, attempt to find directly
    const session = await populateSession(Session.findById(sessionId));
    if (!session) throw new AppError("Session not found", 404);
    return sanitizeSessionForViewer(session, viewer);
  }

  const ObjectId = Session.db.base.Types.ObjectId;
  if (!ObjectId.isValid(sessionId)) {
    // Try slug fallback (e.g. "session-1") before returning 404
    const bySlug = await populateSession(Session.findOne({ slug: sessionId }));
    if (bySlug) return sanitizeSessionForViewer(bySlug, viewer);
    throw new AppError("Session not found", 404);
  }

  const session = await populateSession(Session.findById(sessionId));
  if (!session) {
    throw new AppError("Session not found", 404);
  }

  return sanitizeSessionForViewer(session, viewer);
}

export async function joinSession(sessionId, userId, options = {}) {
  const session = await Session.findById(sessionId);

  if (!session) {
    throw new AppError("Không tìm thấy buổi chơi", 404);
  }

  if (session.status === "cancelled") {
    throw new AppError("Buổi chơi này đã bị hủy, không thể tham gia", 400);
  }

  const uidStr = String(userId);
  const activeEntry = session.players.find(
    (entry) =>
      entry.user.toString() === uidStr &&
      entry.status !== "left" &&
      entry.status !== "rejected",
  );
  if (activeEntry) {
    throw new AppError("Bạn đã đăng ký tham gia buổi chơi này rồi", 409);
  }

  const rawGuest = Number(options?.guestCount ?? 0);
  const guestCount = Number.isFinite(rawGuest)
    ? Math.max(0, Math.min(4, Math.floor(rawGuest)))
    : 0;
  const slotsNeeded = 1 + guestCount;
  const slotsRemaining = Math.max(
    0,
    (session.maxPlayers || 0) - (session.currentPlayersCount || 0),
  );

  if (slotsRemaining <= 0) {
    throw new AppError(
      "Buổi chơi đã đủ người. Bạn có thể đăng ký danh sách chờ để nhận thông báo khi có chỗ trống.",
      400,
    );
  }

  if (slotsNeeded > slotsRemaining) {
    throw new AppError(
      `Buổi chơi chỉ còn ${slotsRemaining} chỗ trống, không đủ cho ${slotsNeeded} người.`,
      400,
    );
  }

  // If user previously left or was rejected, reuse their slot entry instead of duplicating
  const previousEntry = session.players.find(
    (entry) => entry.user.toString() === uidStr,
  );

  // Auto-join immediately if session does not require deposit and has open slots;
  // otherwise set as pending (will auto-promote to joined when deposit is paid or host approves)
  const canAutoJoinFree = !session.depositRequired && slotsRemaining >= slotsNeeded;
  const nextStatus = canAutoJoinFree ? "joined" : "pending";

  if (previousEntry) {
    previousEntry.status = nextStatus;
    previousEntry.paymentStatus = "unpaid";
    previousEntry.attendanceStatus = "registered";
    previousEntry.guestCount = guestCount;
    previousEntry.joinedAt = new Date();
  } else {
    session.players.push({
      user: userId,
      status: nextStatus,
      paymentStatus: "unpaid",
      attendanceStatus: "registered",
      guestCount,
    });
  }

  // Remove user from waitlist if they were waiting
  if (Array.isArray(session.waitlist) && session.waitlist.length > 0) {
    session.waitlist = session.waitlist.filter(
      (w) => String(w.user) !== uidStr,
    );
  }

  if (canAutoJoinFree) {
    session.currentPlayersCount = (session.currentPlayersCount || 1) + slotsNeeded;
    syncSessionStatus(session);
  }

  await session.save();

  // Notify host with real player name
  if (session.host.toString() !== uidStr) {
    const joiningUser = await User.findById(userId)
      .select("name skillLevel")
      .lean();
    const playerName = joiningUser?.name || "Một lông thủ";
    const playerSkill = joiningUser?.skillLevel
      ? ` (Trình ${joiningUser.skillLevel})`
      : "";
    const guestText = guestCount > 0 ? ` cùng +${guestCount} bạn` : "";

    await createNotification({
      recipient: session.host,
      actor: userId,
      type: canAutoJoinFree ? "session_joined" : "session_join_request",
      title: canAutoJoinFree
        ? "Thành viên mới tham gia buổi chơi"
        : "Yêu cầu tham gia buổi chơi",
      message: canAutoJoinFree
        ? `${playerName}${playerSkill} đã tham gia${guestText} tại "${session.title}".`
        : `${playerName}${playerSkill} đã đăng ký tham gia${guestText} tại "${session.title}".`,
      session: session._id,
    });
  }

  const populated = await populateSession(Session.findById(sessionId));
  return sanitizeSessionForViewer(populated, { sub: userId });
}

export async function toggleWaitlist(sessionId, userId) {
  let session = null;
  if (mongoose.Types.ObjectId.isValid(sessionId)) {
    session = await Session.findById(sessionId);
  }
  if (!session) {
    session = await Session.findOne({ slug: sessionId });
  }

  if (!session) {
    throw new AppError("Không tìm thấy buổi chơi", 404);
  }

  if (session.status === "cancelled" || session.status === "completed") {
    throw new AppError("Buổi chơi này đã kết thúc hoặc bị hủy", 400);
  }

  const uidStr = String(userId);
  if (session.host.toString() === uidStr) {
    throw new AppError("Chủ kèo không cần đăng ký danh sách chờ", 400);
  }

  const activeEntry = session.players.find(
    (entry) =>
      entry.user.toString() === uidStr &&
      entry.status !== "left" &&
      entry.status !== "rejected",
  );
  if (activeEntry) {
    throw new AppError("Bạn đã có trong danh sách của buổi chơi này", 400);
  }

  if (!Array.isArray(session.waitlist)) {
    session.waitlist = [];
  }

  const existingIdx = session.waitlist.findIndex(
    (w) => String(w.user) === uidStr,
  );

  let onWaitlist = false;
  if (existingIdx >= 0) {
    session.waitlist.splice(existingIdx, 1);
    onWaitlist = false;
  } else {
    session.waitlist.push({ user: userId, joinedAt: new Date() });
    onWaitlist = true;
  }

  await session.save();

  const populated = await populateSession(Session.findById(session._id));
  return {
    onWaitlist,
    waitlistCount: session.waitlist.length,
    session: sanitizeSessionForViewer(populated, { sub: userId }),
  };
}

export async function respondToJoinRequest(sessionId, hostId, userId, approve) {
  const session = await Session.findById(sessionId);

  if (!session) {
    throw new AppError("Session not found", 404);
  }

  if (session.host.toString() !== hostId.toString()) {
    throw new AppError("Only the host can respond to join requests", 403);
  }

  const participant = session.players.find(
    (p) => p.user.toString() === userId && p.status === "pending",
  );
  if (!participant) {
    throw new AppError("Join request not found", 404);
  }

  if (approve) {
    const slotsNeeded = 1 + (participant.guestCount || 0);
    if (session.currentPlayersCount + slotsNeeded > session.maxPlayers) {
      throw new AppError(
        `Không đủ chỗ trống để duyệt (cần ${slotsNeeded} chỗ, còn ${Math.max(0, session.maxPlayers - session.currentPlayersCount)} chỗ)`,
        400,
      );
    }
    participant.status = "joined";
    session.currentPlayersCount = (session.currentPlayersCount || 0) + slotsNeeded;

    // Nếu thành viên có giao dịch cọc P2P đang chờ Host xác nhận thì tự động đánh dấu đã nhận tiền
    const pendingP2pPayment = await Payment.findOne({
      session: session._id,
      payer: userId,
      status: "pending",
    }).sort({ createdAt: -1 });

    if (pendingP2pPayment) {
      pendingP2pPayment.status = "completed";
      pendingP2pPayment.paidAt = new Date();
      pendingP2pPayment.escrowReleasedAt = new Date();
      await pendingP2pPayment.save();

      participant.paymentStatus = "paid";
      participant.paidAmount = pendingP2pPayment.amount;
      session.totalEscrowHeld =
        (session.totalEscrowHeld || 0) + pendingP2pPayment.amount;
    }

    syncSessionStatus(session);
    await session.save();

    await createNotification({
      recipient: userId,
      actor: hostId,
      type: "session_join_approved",
      title: pendingP2pPayment
        ? "Host đã xác nhận chuyển khoản & duyệt slot"
        : "Yêu cầu được chấp nhận",
      message: pendingP2pPayment
        ? `Host đã xác nhận khoản cọc ${pendingP2pPayment.amount.toLocaleString()}đ và duyệt bạn vào danh sách chính thức buổi "${session.title}".`
        : `Yêu cầu tham gia ${session.title} đã được chấp nhận`,
      session: session._id,
    });
  } else {
    // mark as rejected
    participant.status = "rejected";

    const relatedPayment = await Payment.findOne({
      session: session._id,
      payer: userId,
      status: { $in: ["escrow_held", "completed", "pending"] },
    }).sort({ createdAt: -1 });

    if (relatedPayment) {
      const wasPaid =
        relatedPayment.status === "escrow_held" ||
        relatedPayment.status === "completed";
      relatedPayment.status = wasPaid ? "refunded" : "cancelled";
      if (wasPaid) {
        relatedPayment.refundedAt = new Date();
        relatedPayment.refundReason =
          "Yêu cầu tham gia bị Host từ chối — Liên hệ Host hoàn tiền P2P";
        session.totalEscrowHeld = Math.max(
          0,
          (session.totalEscrowHeld || 0) - relatedPayment.amount,
        );
        participant.paymentStatus = "refunded";
      } else {
        participant.paymentStatus = "unpaid";
      }
      await relatedPayment.save();
    }

    await session.save();

    await createNotification({
      recipient: userId,
      actor: hostId,
      type: "session_join_rejected",
      title: "Yêu cầu không được chấp nhận",
      message: relatedPayment
        ? `Yêu cầu tham gia "${session.title}" không được chấp nhận. Nếu bạn đã chuyển khoản trực tiếp cho Host, hãy nhắn Host trong phòng chat để nhận hoàn trả.`
        : `Yêu cầu tham gia ${session.title} đã bị từ chối`,
      session: session._id,
    });
  }

  return populateSession(Session.findById(sessionId));
}

export async function leaveSession(sessionId, userId) {
  const session = await Session.findById(sessionId);

  if (!session) {
    throw new AppError("Session not found", 404);
  }

  const participant = session.players.find(
    (entry) => entry.user.toString() === userId && entry.status !== "left",
  );
  if (!participant) {
    throw new AppError("You are not part of this session", 400);
  }

  if (session.host.toString() === userId) {
    throw new AppError(
      "Host should cancel or transfer the session instead of leaving",
      400,
    );
  }

  const policyHours = session.cancelPolicyHours || 12;
  const matchTime = new Date(session.datetime).getTime();
  const now = Date.now();
  const diffHours = (matchTime - now) / (1000 * 60 * 60);

  const payment = await Payment.findOne({
    session: session._id,
    payer: userId,
    status: { $in: ["escrow_held", "completed"] },
  });

  const isEligibleForFullRefund = diffHours >= policyHours;

  if (payment) {
    if (isEligibleForFullRefund) {
      payment.status = "refunded";
      payment.refundedAt = new Date();
      payment.refundReason = `Rời buổi chơi trước ${policyHours}h — Đề nghị Host hoàn tiền P2P`;
      await payment.save();
      session.totalEscrowHeld = Math.max(0, (session.totalEscrowHeld || 0) - payment.amount);
      participant.paymentStatus = "refunded";
      participant.attendanceStatus = "cancelled_refund";
    } else {
      payment.status = "forfeited_to_host";
      payment.refundReason = `Rời buổi chơi sát giờ (< ${policyHours}h)`;
      await payment.save();
      participant.paymentStatus = "forfeited";
      participant.attendanceStatus = "no_show";
    }
  }

  const wasJoined = participant.status === "joined";
  const slotsFreed = 1 + (participant.guestCount || 0);
  participant.status = "left";
  if (wasJoined) {
    session.currentPlayersCount = Math.max(
      1,
      session.currentPlayersCount - slotsFreed,
    );
  }
  syncSessionStatus(session);
  await session.save();

  if (wasJoined && session.status === "open" && session.waitlist?.length > 0) {
    await notifyWaitlistOnSlotOpen(session, slotsFreed);
  }

  const populated = await populateSession(Session.findById(sessionId));
  return sanitizeSessionForViewer(populated, { sub: userId });
}

export async function invitePlayer(sessionId, hostId, userId) {
  const session = await Session.findById(sessionId);

  if (!session) {
    throw new AppError("Session not found", 404);
  }

  if (session.host.toString() !== hostId) {
    throw new AppError("Only the host can invite players", 403);
  }

  await createNotification({
    recipient: userId,
    actor: hostId,
    type: "session_invited",
    title: "You were invited to a session",
    message: `You have been invited to join ${session.title}`,
    session: session._id,
  });

  return true;
}

export async function updateSessionStatus(sessionId, hostId, payload) {
  const session = await Session.findById(sessionId);

  if (!session) {
    throw new AppError("Session not found", 404);
  }

  if (session.host.toString() !== hostId.toString()) {
    throw new AppError("Only the host can update session status", 403);
  }

  session.status = payload.status;
  if (payload.cancelReason !== undefined) {
    session.cancelReason = payload.cancelReason;
  }

  if (payload.status === "completed") {
    session.currentPlayersCount = Math.min(
      session.currentPlayersCount,
      session.maxPlayers,
    );
  }

  if (payload.status === "cancelled") {
    await handleSessionCancellationRefunds(session, payload.cancelReason || "Buổi chơi đã bị hủy");
  }

  await session.save();

  if (payload.status === "cancelled") {
    await createNotification({
      recipient: session.host,
      actor: hostId,
      type: "session_cancelled",
      title: "Session cancelled",
      message: `${session.title} has been cancelled.`,
      session: session._id,
    });
  }

  return populateSession(Session.findById(sessionId));
}
