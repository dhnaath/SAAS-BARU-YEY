import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_SUBSCRIPTION_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  Subscription,
  BillingHistoryItem,
  BillingCycle,
  SubscriptionStatus,
} from "./types";

interface SubscriptionStore {
  subscriptions: Subscription[];
  billingHistory: BillingHistoryItem[];
  selectedSubscriptionId: string | null;

  // Actions
  createSubscription: (sub: Omit<Subscription, "id" | "createdAt">) => string;
  updateSubscription: (id: string, updates: Partial<Subscription>) => void;
  deleteSubscription: (id: string) => void;
  setStatus: (id: string, status: SubscriptionStatus) => void;
  recordRenewalPayment: (id: string) => void;
  setSelectedSubscriptionId: (id: string | null) => void;
}

export function getMonthlyEquivalent(price: number, cycle: BillingCycle): number {
  switch (cycle) {
    case "weekly":
      return Math.round(price * 4.33);
    case "monthly":
      return price;
    case "quarterly":
      return Math.round(price / 3);
    case "semi-annually":
      return Math.round(price / 6);
    case "annually":
      return Math.round(price / 12);
    default:
      return price;
  }
}

const INITIAL_SUBSCRIPTIONS: Subscription[] = [];

const INITIAL_BILLING_HISTORY: BillingHistoryItem[] = [];

export const useSubscriptionStore = create<SubscriptionStore>()(
  persist(
    (set, get) => ({
      subscriptions: INITIAL_SUBSCRIPTIONS,
      billingHistory: INITIAL_BILLING_HISTORY,
      selectedSubscriptionId: null,

      createSubscription: (data) => {
        const id = `sub-${Date.now()}`;
        const newSub: Subscription = {
          ...data,
          id,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ subscriptions: [newSub, ...state.subscriptions] }));
        return id;
      },

      updateSubscription: (id, updates) => {
        set((state) => ({
          subscriptions: state.subscriptions.map((s) =>
            s.id === id ? { ...s, ...updates } : s
          ),
        }));
      },

      deleteSubscription: (id) => {
        set((state) => ({
          subscriptions: state.subscriptions.filter((s) => s.id !== id),
          billingHistory: state.billingHistory.filter((b) => b.subscriptionId !== id),
          selectedSubscriptionId:
            state.selectedSubscriptionId === id ? null : state.selectedSubscriptionId,
        }));
      },

      setStatus: (id, status) => {
        set((state) => ({
          subscriptions: state.subscriptions.map((s) =>
            s.id === id ? { ...s, status } : s
          ),
        }));
      },

      recordRenewalPayment: (id) => {
        const { subscriptions, billingHistory } = get();
        const sub = subscriptions.find((s) => s.id === id);
        if (!sub) return;

        // Create billing item
        const newBilling: BillingHistoryItem = {
          id: `bill-${Date.now()}`,
          subscriptionId: sub.id,
          subscriptionName: sub.name,
          billingDate: new Date().toISOString().split("T")[0],
          amount: sub.price,
          currency: sub.currency,
          status: "paid",
          paymentMethod: sub.paymentMethod,
          notes: `Pembayaran perpanjangan siklus ${sub.billingCycle}`,
        };

        // Advance nextRenewalDate based on cycle
        const currentNext = new Date(sub.nextRenewalDate);
        if (sub.billingCycle === "weekly") {
          currentNext.setDate(currentNext.getDate() + 7);
        } else if (sub.billingCycle === "monthly") {
          currentNext.setMonth(currentNext.getMonth() + 1);
        } else if (sub.billingCycle === "quarterly") {
          currentNext.setMonth(currentNext.getMonth() + 3);
        } else if (sub.billingCycle === "semi-annually") {
          currentNext.setMonth(currentNext.getMonth() + 6);
        } else if (sub.billingCycle === "annually") {
          currentNext.setFullYear(currentNext.getFullYear() + 1);
        }

        const nextDateStr = currentNext.toISOString().split("T")[0];

        set({
          billingHistory: [newBilling, ...billingHistory],
          subscriptions: subscriptions.map((s) =>
            s.id === id
              ? {
                  ...s,
                  nextRenewalDate: nextDateStr,
                  status: s.status === "trial" ? "active" : s.status,
                }
              : s
          ),
        });
      },

      setSelectedSubscriptionId: (id) => set({ selectedSubscriptionId: id }),
    }),
    {
      name: "ecosystem-subscription-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<SubscriptionStore>;
        return {
          ...state,
          subscriptions: filterExactSeedRecords(Array.isArray(state.subscriptions) ? state.subscriptions : [], LEGACY_SUBSCRIPTION_SEED_FINGERPRINTS.subscriptions),
          billingHistory: filterExactSeedRecords(Array.isArray(state.billingHistory) ? state.billingHistory : [], LEGACY_SUBSCRIPTION_SEED_FINGERPRINTS.billingHistory),
        } as SubscriptionStore;
      },
    }
  )
);
