"use client";

import { create } from "zustand";

export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "clvl-theme";

function applyThemeToDocument(theme: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", theme === "dark" ? "#090e17" : "#059669");
  }
}

type ThemeState = {
  theme: ThemeMode;
  hydrated: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  syncFromStorage: () => void;
};

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: "light",
  hydrated: false,
  setTheme: (theme) => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, theme);
      }
    } catch {}
    applyThemeToDocument(theme);
    set({ theme, hydrated: true });
  },
  toggleTheme: () => {
    const next: ThemeMode = get().theme === "dark" ? "light" : "dark";
    get().setTheme(next);
  },
  syncFromStorage: () => {
    if (typeof window === "undefined") return;
    let saved: ThemeMode = "light";
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === "dark") {
        saved = "dark";
      }
    } catch {}
    applyThemeToDocument(saved);
    set({ theme: saved, hydrated: true });
  },
}));
