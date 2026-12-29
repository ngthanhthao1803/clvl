import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    senderName: { type: String, trim: true, maxlength: 80, default: "" },
    senderContact: { type: String, trim: true, maxlength: 120, default: "" },
    category: {
      type: String,
      enum: ["feature", "bug", "venue", "ui", "other"],
      default: "feature",
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 1500,
    },
    pageUrl: { type: String, trim: true, maxlength: 300, default: "" },
    status: {
      type: String,
      enum: ["new", "reviewed", "planned", "done", "dismissed"],
      default: "new",
      index: true,
    },
    adminNote: { type: String, trim: true, maxlength: 500, default: "" },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

feedbackSchema.index({ status: 1, createdAt: -1 });

export const Feedback = mongoose.model("Feedback", feedbackSchema);
