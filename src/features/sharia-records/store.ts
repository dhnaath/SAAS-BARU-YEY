import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "@/core/persistStorage";
import type {
  PartnershipCapitalEntry,
  ProfitSharingRecord,
  RibaExposureItem,
  ShariaScreeningEntry,
  SocialContributionRecord,
  TakafulContributionEntry,
  UserWealthAssetItem,
  WaqfImpactProgram,
} from "./types";

interface ShariaRecordsState {
  socialContributions: SocialContributionRecord[];
  waqfPrograms: WaqfImpactProgram[];
  profitSharings: ProfitSharingRecord[];
  partnerships: PartnershipCapitalEntry[];
  takafulContributions: TakafulContributionEntry[];
  wealthAssets: UserWealthAssetItem[];
  goldPricePerGramIdr: number;
  screenings: ShariaScreeningEntry[];
  ribaExposures: RibaExposureItem[];

  upsertSocialContribution: (item: SocialContributionRecord) => void;
  deleteSocialContribution: (id: string) => void;

  upsertWaqfProgram: (item: WaqfImpactProgram) => void;
  deleteWaqfProgram: (id: string) => void;

  upsertProfitSharing: (item: ProfitSharingRecord) => void;
  deleteProfitSharing: (id: string) => void;

  upsertPartnership: (item: PartnershipCapitalEntry) => void;
  deletePartnership: (id: string) => void;

  upsertTakafulContribution: (item: TakafulContributionEntry) => void;
  deleteTakafulContribution: (id: string) => void;

  upsertWealthAsset: (item: UserWealthAssetItem) => void;
  deleteWealthAsset: (id: string) => void;
  setGoldPricePerGramIdr: (price: number) => void;

  upsertScreening: (item: ShariaScreeningEntry) => void;
  deleteScreening: (id: string) => void;

  upsertRibaExposure: (item: RibaExposureItem) => void;
  deleteRibaExposure: (id: string) => void;
}

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [item, ...list];
}

export const useShariaRecordsStore = create<ShariaRecordsState>()(
  persist(
    (set) => ({
      // Strictly empty default state per AGENTS.md (no runtime dummy/seed user records)
      socialContributions: [],
      waqfPrograms: [],
      profitSharings: [],
      partnerships: [],
      takafulContributions: [],
      wealthAssets: [],
      goldPricePerGramIdr: 1500000,
      screenings: [],
      ribaExposures: [],

      upsertSocialContribution: (item) =>
        set((s) => ({
          socialContributions: upsertById(s.socialContributions, item),
        })),
      deleteSocialContribution: (id) =>
        set((s) => ({
          socialContributions: s.socialContributions.filter((x) => x.id !== id),
        })),

      upsertWaqfProgram: (item) =>
        set((s) => ({ waqfPrograms: upsertById(s.waqfPrograms, item) })),
      deleteWaqfProgram: (id) =>
        set((s) => ({
          waqfPrograms: s.waqfPrograms.filter((x) => x.id !== id),
        })),

      upsertProfitSharing: (item) =>
        set((s) => ({ profitSharings: upsertById(s.profitSharings, item) })),
      deleteProfitSharing: (id) =>
        set((s) => ({
          profitSharings: s.profitSharings.filter((x) => x.id !== id),
        })),

      upsertPartnership: (item) =>
        set((s) => ({ partnerships: upsertById(s.partnerships, item) })),
      deletePartnership: (id) =>
        set((s) => ({
          partnerships: s.partnerships.filter((x) => x.id !== id),
        })),

      upsertTakafulContribution: (item) =>
        set((s) => ({
          takafulContributions: upsertById(s.takafulContributions, item),
        })),
      deleteTakafulContribution: (id) =>
        set((s) => ({
          takafulContributions: s.takafulContributions.filter((x) => x.id !== id),
        })),

      upsertWealthAsset: (item) =>
        set((s) => ({ wealthAssets: upsertById(s.wealthAssets, item) })),
      deleteWealthAsset: (id) =>
        set((s) => ({
          wealthAssets: s.wealthAssets.filter((x) => x.id !== id),
        })),
      setGoldPricePerGramIdr: (price) =>
        set({ goldPricePerGramIdr: Math.max(0, price) }),

      upsertScreening: (item) =>
        set((s) => ({ screenings: upsertById(s.screenings, item) })),
      deleteScreening: (id) =>
        set((s) => ({ screenings: s.screenings.filter((x) => x.id !== id) })),

      upsertRibaExposure: (item) =>
        set((s) => ({ ribaExposures: upsertById(s.ribaExposures, item) })),
      deleteRibaExposure: (id) =>
        set((s) => ({
          ribaExposures: s.ribaExposures.filter((x) => x.id !== id),
        })),
    }),
    {
      name: "sharia-records-workspace-storage",
      storage: createWorkspaceStorage(),
    }
  )
);
