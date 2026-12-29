import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createFeedback,
  getAdminFeedbacks,
  updateAdminFeedback,
  deleteAdminFeedback,
} from "../services/feedback.service.js";

export const createFeedbackController = asyncHandler(async (req, res) => {
  const feedback = await createFeedback(req.body, req.user);
  res.status(201).json({
    success: true,
    message: "Cảm ơn bạn đã gửi góp ý cho Admin!",
    data: { feedback },
  });
});

export const getAdminFeedbacksController = asyncHandler(async (req, res) => {
  const result = await getAdminFeedbacks(req.query);
  res.status(200).json({ success: true, data: result });
});

export const updateAdminFeedbackController = asyncHandler(async (req, res) => {
  const feedback = await updateAdminFeedback(
    req.user.sub,
    req.params.id,
    req.body,
  );
  res.status(200).json({ success: true, data: { feedback } });
});

export const deleteAdminFeedbackController = asyncHandler(async (req, res) => {
  const result = await deleteAdminFeedback(req.params.id);
  res.status(200).json({ success: true, data: result });
});
