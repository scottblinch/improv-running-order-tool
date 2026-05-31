import { create } from 'zustand';

type PrintPreviewStore = {
  enabled: boolean;
  toggle: () => void;
  disable: () => void;
};

export const usePrintPreviewStore = create<PrintPreviewStore>((set) => ({
  enabled: false,
  toggle: () => set((state) => ({ enabled: !state.enabled })),
  disable: () => set({ enabled: false }),
}));
