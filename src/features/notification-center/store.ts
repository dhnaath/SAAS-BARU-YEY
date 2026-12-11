import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_NOTIFICATION_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  AppNotification,
  NotificationCategoryType,
  NotificationPreference,
  DeliveryChannel,
} from "./types";

interface NotificationStore {
  notifications: AppNotification[];
  preferences: NotificationPreference[];
  selectedCategory: NotificationCategoryType | "all";
  selectedSourceApp: string | "all";
  performedActionCount: number;

  // Actions
  markAsRead: (id: string) => void;
  markAsUnread: (id: string) => void;
  markAllAsRead: () => void;
  archiveNotification: (id: string) => void;
  unarchiveNotification: (id: string) => void;
  deleteNotification: (id: string) => void;
  performQuickAction: (notificationId: string, actionId: string) => { success: boolean; message: string };
  updatePreference: (type: NotificationCategoryType, channels: DeliveryChannel[], isMuted: boolean) => void;
  addNotification: (data: Omit<AppNotification, "id" | "createdAt" | "status">) => void;
  setSelectedCategory: (cat: NotificationCategoryType | "all") => void;
  setSelectedSourceApp: (app: string | "all") => void;
  clearAll: () => void;
}

const INITIAL_NOTIFICATIONS: AppNotification[] = [];

const INITIAL_PREFERENCES: NotificationPreference[] = [
  { userId: "current_user", type: "approval_request", channels: ["in_app", "push", "email"], isMuted: false },
  { userId: "current_user", type: "reminder", channels: ["in_app", "push"], isMuted: false },
  { userId: "current_user", type: "mention", channels: ["in_app", "push"], isMuted: false },
  { userId: "current_user", type: "assignment", channels: ["in_app", "email"], isMuted: false },
  { userId: "current_user", type: "comment", channels: ["in_app"], isMuted: false },
  { userId: "current_user", type: "system", channels: ["in_app"], isMuted: false },
];

export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set, get) => ({
      notifications: INITIAL_NOTIFICATIONS,
      preferences: INITIAL_PREFERENCES,
      selectedCategory: "all",
      selectedSourceApp: "all",
      performedActionCount: 0,

      markAsRead: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, status: "read", readAt: new Date().toISOString() } : n
          ),
        }));
      },

      markAsUnread: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, status: "unread", readAt: null } : n
          ),
        }));
      },

      markAllAsRead: () => {
        const now = new Date().toISOString();
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.status === "unread" ? { ...n, status: "read", readAt: now } : n
          ),
        }));
      },

      archiveNotification: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, status: "archived" } : n
          ),
        }));
      },

      unarchiveNotification: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, status: "read" } : n
          ),
        }));
      },

      deleteNotification: (id) => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
      },

      performQuickAction: (notificationId, actionId) => {
        const notif = get().notifications.find((n) => n.id === notificationId);
        if (!notif || !notif.quickActions) {
          return { success: false, message: "Aksi tidak ditemukan." };
        }

        const action = notif.quickActions.find((a) => a.id === actionId);
        if (!action) {
          return { success: false, message: "Aksi tidak valid." };
        }

        // Mark quick action as performed and auto-mark notification as read
        set((state) => ({
          performedActionCount: state.performedActionCount + 1,
          notifications: state.notifications.map((n) =>
            n.id === notificationId
              ? {
                  ...n,
                  status: "read",
                  readAt: new Date().toISOString(),
                  quickActions: n.quickActions?.map((qa) =>
                    qa.id === actionId ? { ...qa, performed: true } : qa
                  ),
                }
              : n
          ),
        }));

        let msg = `Aksi "${action.label}" berhasil dieksekusi ke ${action.targetApp}!`;
        if (action.actionType === "approve") {
          msg = `Disetujui! Status entity ${action.targetId} di ${action.targetApp} telah diperbarui.`;
        } else if (action.actionType === "complete") {
          msg = `Tugas ${action.targetId} telah ditandai Selesai.`;
        }

        return { success: true, message: msg };
      },

      updatePreference: (type, channels, isMuted) => {
        set((state) => ({
          preferences: state.preferences.map((p) =>
            p.type === type ? { ...p, channels, isMuted } : p
          ),
        }));
      },

      addNotification: (data) => {
        const newNotif: AppNotification = {
          ...data,
          id: `notif-${Date.now()}`,
          createdAt: new Date().toISOString(),
          status: "unread",
          readAt: null,
        };
        set((state) => ({
          notifications: [newNotif, ...state.notifications],
        }));
      },

      setSelectedCategory: (cat) => set({ selectedCategory: cat }),
      setSelectedSourceApp: (app) => set({ selectedSourceApp: app }),

      clearAll: () => set({ notifications: [] }),
    }),
    {
      name: "ecosystem-notification-center-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<NotificationStore>;
        const nextNotifications = filterExactSeedRecords(Array.isArray(state.notifications) ? state.notifications : [], LEGACY_NOTIFICATION_SEED_FINGERPRINTS.notifications);
        const wasUntouchedSeedCount = state.performedActionCount === 14 && nextNotifications.length === 0;
        return {
          ...state,
          notifications: nextNotifications,
          performedActionCount: wasUntouchedSeedCount ? 0 : (state.performedActionCount ?? 0),
        } as NotificationStore;
      },
    }
  )
);
