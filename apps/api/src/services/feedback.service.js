import { Feedback } from "../models/Feedback.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { createNotification } from "./notifications.service.js";

const CATEGORY_LABELS = {
  feature: "Đề xuất tính năng",
  bug: "Báo lỗi",
  venue: "Bổ sung sân",
  ui: "Giao diện",
  other: "Góp ý khác",
};

export async function createFeedback(payload, viewer = null) {
  const userId = viewer?.sub || viewer?.id || null;
  let senderName = (payload.senderName || "").trim();
  let senderContact = (payload.senderContact || "").trim();

  if (userId) {
    const userDoc = await User.findById(userId)
      .select("name email phone")
      .lean();
    if (userDoc) {
      if (!senderName) senderName = userDoc.name || "";
      if (!senderContact) senderContact = userDoc.phone || userDoc.email || "";
    }
  }

  const category = payload.category || "feature";
  const message = (payload.message || "").trim();
  const pageUrl = (payload.pageUrl || "").trim().slice(0, 300);

  const feedback = await Feedback.create({
    user: userId || null,
    senderName: senderName || "Khách ẩn danh",
    senderContact,
    category,
    message,
    pageUrl,
    status: "new",
  });

  // Notify admins so they see new suggestions promptly
  try {
    const admins = await User.find({
      role: { $in: ["admin", "superadmin"] },
      isActive: { $ne: false },
    })
      .select("_id")
      .lean();

    const preview =
      message.length > 110 ? `${message.slice(0, 110)}...` : message;
    const catLabel = CATEGORY_LABELS[category] || "Góp ý";

    await Promise.all(
      admins.map((adm) =>
        createNotification({
          recipient: adm._id,
          actor: userId || undefined,
          type: "system",
          title: `[${catLabel}] Góp ý mới từ ${feedback.senderName}`,
          message: preview,
        }).catch(() => {}),
      ),
    );
  } catch {
    // Non-blocking notification failure
  }

  return feedback;
}

export async function getAdminFeedbacks(query = {}) {
  const {
    status = "",
    category = "",
    search = "",
    page = 1,
    limit = 20,
  } = query;

  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (search && search.trim()) {
    const reg = new RegExp(search.trim(), "i");
    filter.$or = [
      { message: reg },
      { senderName: reg },
      { senderContact: reg },
      { pageUrl: reg },
      { adminNote: reg },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [items, total, newCount, plannedCount, doneCount] = await Promise.all([
    Feedback.find(filter)
      .populate("user", "name email avatar skillLevel")
      .populate("reviewedBy", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Feedback.countDocuments(filter),
    Feedback.countDocuments({ status: "new" }),
    Feedback.countDocuments({ status: "planned" }),
    Feedback.countDocuments({ status: "done" }),
  ]);

  return {
    items,
    summary: {
      newCount,
      plannedCount,
      doneCount,
    },
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  };
}

export async function updateAdminFeedback(adminId, id, payload = {}) {
  const feedback = await Feedback.findById(id);
  if (!feedback) {
    throw new AppError("Không tìm thấy góp ý", 404);
  }

  if (payload.status !== undefined) {
    feedback.status = payload.status;
  }
  if (payload.adminNote !== undefined) {
    feedback.adminNote = String(payload.adminNote || "").trim();
  }
  feedback.reviewedBy = adminId;
  feedback.reviewedAt = new Date();
  await feedback.save();

  return Feedback.findById(feedback._id)
    .populate("user", "name email avatar skillLevel")
    .populate("reviewedBy", "name")
    .lean();
}

export async function deleteAdminFeedback(id) {
  const deleted = await Feedback.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Không tìm thấy góp ý", 404);
  }
  return { deletedId: id };
}
