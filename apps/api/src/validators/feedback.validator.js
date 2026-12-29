import { z } from "zod";

export const feedbackCategories = ["feature", "bug", "venue", "ui", "other"];
export const feedbackStatuses = [
  "new",
  "reviewed",
  "planned",
  "done",
  "dismissed",
];

export const createFeedbackSchema = z.object({
  category: z.enum(feedbackCategories).optional().default("feature"),
  message: z
    .string()
    .trim()
    .min(5, "Vui lòng nhập nội dung góp ý ít nhất 5 ký tự")
    .max(1500, "Nội dung góp ý tối đa 1500 ký tự"),
  senderName: z.string().trim().max(80).optional().or(z.literal("")),
  senderContact: z.string().trim().max(120).optional().or(z.literal("")),
  pageUrl: z.string().trim().max(300).optional().or(z.literal("")),
});

export const updateFeedbackSchema = z.object({
  status: z.enum(feedbackStatuses).optional(),
  adminNote: z.string().trim().max(500).optional(),
});
