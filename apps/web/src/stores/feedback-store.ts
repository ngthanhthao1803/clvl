"use client";

import { create } from "zustand";

export type FeedbackCategory = "feature" | "bug" | "venue" | "ui" | "other";

type FeedbackModalState = {
  isOpen: boolean;
  defaultCategory: FeedbackCategory;
  open: (category?: FeedbackCategory) => void;
  close: () => void;
};

export const useFeedbackStore = create<FeedbackModalState>((set) => ({
  isOpen: false,
  defaultCategory: "feature",
  open: (category = "feature") =>
    set({ isOpen: true, defaultCategory: category }),
  close: () => set({ isOpen: false }),
}));
