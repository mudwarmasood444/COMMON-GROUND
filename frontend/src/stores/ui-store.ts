/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UiState {
  sidebarCollapsed: boolean;
  closedGroups: string[];
  toggleSidebar: () => void;
  toggleGroup: (id: string) => void;
}

/** Per-device UI preferences only (sidebar width, collapsed groups). Nothing sensitive. */
export const useUi = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      closedGroups: [],
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      toggleGroup: (id) => set((s) => ({ closedGroups: s.closedGroups.includes(id) ? s.closedGroups.filter((g) => g !== id) : [...s.closedGroups, id] })),
    }),
    { name: "commonground-ui", version: 1 },
  ),
);
