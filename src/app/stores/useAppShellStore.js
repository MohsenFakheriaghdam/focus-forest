import { create } from "zustand";

export const useAppShellStore = create((set) => ({
  mobileNavigationOpen: false,
  closeMobileNavigation: () => set({ mobileNavigationOpen: false }),
  toggleMobileNavigation: () =>
    set((state) => ({ mobileNavigationOpen: !state.mobileNavigationOpen })),
}));
