import { create } from "zustand";

/** Top-level application views. */
export type AppView = "menu" | "lobby" | "game";

interface UIState {
  view: AppView;
  setView: (view: AppView) => void;
}

/** Manages global UI navigation state. */
export const useUIStore = create<UIState>((set) => ({
  view: "menu",
  setView: (view) => set({ view }),
}));