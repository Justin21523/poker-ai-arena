import { create } from "zustand";

interface DebugState {
  showDebugPanel: boolean;
  revealAllCards: boolean;
  showAIDecisions: boolean;
  showBTTrace: boolean;
  toggleDebugPanel: () => void;
  toggleRevealAllCards: () => void;
  toggleShowAIDecisions: () => void;
  toggleShowBTTrace: () => void;
}

/** Manages developer and debug overlay settings. */
export const useDebugStore = create<DebugState>((set) => ({
  showDebugPanel: false,
  revealAllCards: false,
  showAIDecisions: true,
  showBTTrace: true,
  toggleDebugPanel: () => set((s) => ({ showDebugPanel: !s.showDebugPanel })),
  toggleRevealAllCards: () => set((s) => ({ revealAllCards: !s.revealAllCards })),
  toggleShowAIDecisions: () => set((s) => ({ showAIDecisions: !s.showAIDecisions })),
  toggleShowBTTrace: () => set((s) => ({ showBTTrace: !s.showBTTrace })),
}));