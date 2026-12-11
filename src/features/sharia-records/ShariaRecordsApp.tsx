import React, { useCallback, useMemo, useState } from "react";
import { ArrowLeft, Database, Download, Eye, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { HeaderNavPills, ShellHeader } from "@/app/shell-header";
import { useShellSections } from "@/app/shell-sections";
import { useShariaRecordsStore } from "./store";
import {
  PartnershipCapitalEntry,
  ProfitSharingRecord,
  RibaExposureItem,
  ShariaRecordsDataMode,
  ShariaRecordsTab,
  ShariaScreeningEntry,
  SocialContributionRecord,
  TakafulContributionEntry,
  UserWealthAssetItem,
  WaqfImpactProgram,
} from "./types";
import { createShariaRecordsSimulationBundle } from "./recordsData";
import {
  SocialContributionPane,
  WaqfImpactPane,
} from "./components/SocialAndWaqfPane";
import {
  PartnershipCapitalPane,
  ProfitSharingPane,
  TakafulContributionPane,
} from "./components/EquityAndTakafulPane";
import {
  RibaExposurePane,
  ShariaScreeningPane,
  ZakatClassificationPane,
} from "./components/ZakatScreeningRibaPane";

interface ShariaRecordsAppProps {
  activeTab: ShariaRecordsTab;
  onChangeTab: (tab: ShariaRecordsTab) => void;
  onBackToHub: () => void;
}

const TAB_HEADINGS: Record<ShariaRecordsTab, { title: string; subtitle: string }> = {
  "social-contributions": {
    title: "Social Contribution Register",
    subtitle:
      "Buku registrasi penyaluran dana sosial syariah mencakup Tabarru', Hibah, Infaq/Sedekah, dan pinjaman kebajikan Qardh Hasan.",
  },
  "waqf-impact": {
    title: "Waqf Impact Analytics",
    subtitle:
      "Pemantauan pokok aset wakaf abadi, surplus hasil pengelolaan yang disalurkan kepada mauquf 'alaih, dan jangkauan penerima manfaat.",
  },
  "mudharabah-distribution": {
    title: "Profit-Sharing Distribution Record",
    subtitle:
      "Catatan realisasi distribusi bagi hasil Mudharabah antara Shahibul Maal dan Mudharib berdasarkan nisbah dan audit laba-rugi.",
  },
  "musharakah-capital": {
    title: "Partnership Capital Tracker",
    subtitle:
      "Pelacakan porsi modal bersama (Syirkah / Musyarakah) dan progres pembelian porsi kepemilikan pada skema Musyarakah Mutanaqisah.",
  },
  "takaful-contributions": {
    title: "Takaful Contribution Tracker",
    subtitle:
      "Pencatatan kontribusi polis Takaful dengan pemisahan transparan antara Dana Tabarru', Ujrah Wakalah, dan Dana Investasi Peserta.",
  },
  "zakat-classification": {
    title: "Wealth Classification Guide",
    subtitle:
      "Panduan klasifikasi harta wajib zakat, pengecualian aset konsumsi, utang pengurang, serta lembar estimasi nisab 85 gram emas.",
  },
  "screening-history": {
    title: "Sharia Screening History",
    subtitle:
      "Riwayat penapisan saham berbasis parameter kuantitatif OJK/DES (utang berbasis bunga ≤45% dan pendapatan non-halal ≤10%).",
  },
  "riba-exposure": {
    title: "Riba Exposure Assessment",
    subtitle:
      "Asesmen fasilitas berbunga, klasifikasi indikator riba, perhitungan kebutuhan cleansing dana, dan rencana hijrah ke akad syariah.",
  },
};

function upsertList<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [item, ...list];
}

export const ShariaRecordsApp: React.FC<ShariaRecordsAppProps> = ({
  activeTab,
  onChangeTab,
  onBackToHub,
}) => {
  const local = useShariaRecordsStore();
  const [dataMode, setDataMode] = useState<ShariaRecordsDataMode>("local");
  const [sim, setSim] = useState(() => createShariaRecordsSimulationBundle());

  const socialContributions =
    dataMode === "local" ? local.socialContributions : sim.socialContributions;
  const waqfPrograms =
    dataMode === "local" ? local.waqfPrograms : sim.waqfPrograms;
  const profitSharings =
    dataMode === "local" ? local.profitSharings : sim.profitSharings;
  const partnerships =
    dataMode === "local" ? local.partnerships : sim.partnerships;
  const takafulContributions =
    dataMode === "local" ? local.takafulContributions : sim.takafulContributions;
  const wealthAssets =
    dataMode === "local" ? local.wealthAssets : sim.wealthAssets;
  const goldPricePerGramIdr =
    dataMode === "local" ? local.goldPricePerGramIdr : sim.goldPricePerGramIdr;
  const screenings = dataMode === "local" ? local.screenings : sim.screenings;
  const ribaExposures =
    dataMode === "local" ? local.ribaExposures : sim.ribaExposures;

  const upsertSocial = useCallback(
    (item: SocialContributionRecord) => {
      if (dataMode === "local") local.upsertSocialContribution(item);
      else
        setSim((p) => ({
          ...p,
          socialContributions: upsertList(p.socialContributions, item),
        }));
    },
    [dataMode, local]
  );
  const deleteSocial = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteSocialContribution(id);
      else
        setSim((p) => ({
          ...p,
          socialContributions: p.socialContributions.filter((x) => x.id !== id),
        }));
    },
    [dataMode, local]
  );

  const upsertWaqf = useCallback(
    (item: WaqfImpactProgram) => {
      if (dataMode === "local") local.upsertWaqfProgram(item);
      else
        setSim((p) => ({ ...p, waqfPrograms: upsertList(p.waqfPrograms, item) }));
    },
    [dataMode, local]
  );
  const deleteWaqf = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteWaqfProgram(id);
      else
        setSim((p) => ({
          ...p,
          waqfPrograms: p.waqfPrograms.filter((x) => x.id !== id),
        }));
    },
    [dataMode, local]
  );

  const upsertProfit = useCallback(
    (item: ProfitSharingRecord) => {
      if (dataMode === "local") local.upsertProfitSharing(item);
      else
        setSim((p) => ({
          ...p,
          profitSharings: upsertList(p.profitSharings, item),
        }));
    },
    [dataMode, local]
  );
  const deleteProfit = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteProfitSharing(id);
      else
        setSim((p) => ({
          ...p,
          profitSharings: p.profitSharings.filter((x) => x.id !== id),
        }));
    },
    [dataMode, local]
  );

  const upsertPartnership = useCallback(
    (item: PartnershipCapitalEntry) => {
      if (dataMode === "local") local.upsertPartnership(item);
      else
        setSim((p) => ({
          ...p,
          partnerships: upsertList(p.partnerships, item),
        }));
    },
    [dataMode, local]
  );
  const deletePartnership = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deletePartnership(id);
      else
        setSim((p) => ({
          ...p,
          partnerships: p.partnerships.filter((x) => x.id !== id),
        }));
    },
    [dataMode, local]
  );

  const upsertTakaful = useCallback(
    (item: TakafulContributionEntry) => {
      if (dataMode === "local") local.upsertTakafulContribution(item);
      else
        setSim((p) => ({
          ...p,
          takafulContributions: upsertList(p.takafulContributions, item),
        }));
    },
    [dataMode, local]
  );
  const deleteTakaful = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteTakafulContribution(id);
      else
        setSim((p) => ({
          ...p,
          takafulContributions: p.takafulContributions.filter((x) => x.id !== id),
        }));
    },
    [dataMode, local]
  );

  const upsertWealthAsset = useCallback(
    (item: UserWealthAssetItem) => {
      if (dataMode === "local") local.upsertWealthAsset(item);
      else
        setSim((p) => ({
          ...p,
          wealthAssets: upsertList(p.wealthAssets, item),
        }));
    },
    [dataMode, local]
  );
  const deleteWealthAsset = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteWealthAsset(id);
      else
        setSim((p) => ({
          ...p,
          wealthAssets: p.wealthAssets.filter((x) => x.id !== id),
        }));
    },
    [dataMode, local]
  );
  const setGoldPrice = useCallback(
    (price: number) => {
      if (dataMode === "local") local.setGoldPricePerGramIdr(price);
      else setSim((p) => ({ ...p, goldPricePerGramIdr: Math.max(0, price) }));
    },
    [dataMode, local]
  );

  const upsertScreening = useCallback(
    (item: ShariaScreeningEntry) => {
      if (dataMode === "local") local.upsertScreening(item);
      else
        setSim((p) => ({ ...p, screenings: upsertList(p.screenings, item) }));
    },
    [dataMode, local]
  );
  const deleteScreening = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteScreening(id);
      else
        setSim((p) => ({
          ...p,
          screenings: p.screenings.filter((x) => x.id !== id),
        }));
    },
    [dataMode, local]
  );

  const upsertRiba = useCallback(
    (item: RibaExposureItem) => {
      if (dataMode === "local") local.upsertRibaExposure(item);
      else
        setSim((p) => ({
          ...p,
          ribaExposures: upsertList(p.ribaExposures, item),
        }));
    },
    [dataMode, local]
  );
  const deleteRiba = useCallback(
    (id: string) => {
      if (dataMode === "local") local.deleteRibaExposure(id);
      else
        setSim((p) => ({
          ...p,
          ribaExposures: p.ribaExposures.filter((x) => x.id !== id),
        }));
    },
    [dataMode, local]
  );

  const hasExportable =
    socialContributions.length > 0 ||
    waqfPrograms.length > 0 ||
    profitSharings.length > 0 ||
    partnerships.length > 0 ||
    takafulContributions.length > 0 ||
    wealthAssets.length > 0 ||
    screenings.length > 0 ||
    ribaExposures.length > 0;

  const handleExportJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      mode: dataMode,
      socialContributions,
      waqfPrograms,
      profitSharings,
      partnerships,
      takafulContributions,
      wealthAssets,
      goldPricePerGramIdr,
      screenings,
      ribaExposures,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sharia-records-${dataMode}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [
    dataMode,
    socialContributions,
    waqfPrograms,
    profitSharings,
    partnerships,
    takafulContributions,
    wealthAssets,
    goldPricePerGramIdr,
    screenings,
    ribaExposures,
  ]);

  const shellSections = useMemo(
    () => [
      {
        id: "social-contributions",
        label: `Social Contributions (${socialContributions.length})`,
        active: activeTab === "social-contributions",
        onSelect: () => onChangeTab("social-contributions"),
      },
      {
        id: "waqf-impact",
        label: `Waqf Impact (${waqfPrograms.length})`,
        active: activeTab === "waqf-impact",
        onSelect: () => onChangeTab("waqf-impact"),
      },
      {
        id: "mudharabah-distribution",
        label: `Profit-Sharing (${profitSharings.length})`,
        active: activeTab === "mudharabah-distribution",
        onSelect: () => onChangeTab("mudharabah-distribution"),
      },
      {
        id: "musharakah-capital",
        label: `Partnership Capital (${partnerships.length})`,
        active: activeTab === "musharakah-capital",
        onSelect: () => onChangeTab("musharakah-capital"),
      },
      {
        id: "takaful-contributions",
        label: `Takaful Tracker (${takafulContributions.length})`,
        active: activeTab === "takaful-contributions",
        onSelect: () => onChangeTab("takaful-contributions"),
      },
      {
        id: "zakat-classification",
        label: "Wealth Classification Guide",
        active: activeTab === "zakat-classification",
        onSelect: () => onChangeTab("zakat-classification"),
      },
      {
        id: "screening-history",
        label: `Screening History (${screenings.length})`,
        active: activeTab === "screening-history",
        onSelect: () => onChangeTab("screening-history"),
      },
      {
        id: "riba-exposure",
        label: `Riba Assessment (${ribaExposures.length})`,
        active: activeTab === "riba-exposure",
        onSelect: () => onChangeTab("riba-exposure"),
      },
    ],
    [
      activeTab,
      socialContributions.length,
      waqfPrograms.length,
      profitSharings.length,
      partnerships.length,
      takafulContributions.length,
      screenings.length,
      ribaExposures.length,
      onChangeTab,
    ]
  );

  useShellSections(shellSections);

  const heading = TAB_HEADINGS[activeTab];

  return (
    <div className="w-full max-w-[1520px] mx-auto py-3 space-y-5">
      <ShellHeader>
        <HeaderNavPills
          items={[
            { id: "social-contributions" as ShariaRecordsTab, label: "Social", count: socialContributions.length },
            { id: "waqf-impact" as ShariaRecordsTab, label: "Waqf", count: waqfPrograms.length },
            { id: "mudharabah-distribution" as ShariaRecordsTab, label: "Profit-Sharing", count: profitSharings.length },
            { id: "musharakah-capital" as ShariaRecordsTab, label: "Capital", count: partnerships.length },
            { id: "takaful-contributions" as ShariaRecordsTab, label: "Takaful", count: takafulContributions.length },
            { id: "zakat-classification" as ShariaRecordsTab, label: "Zakat Guide" },
            { id: "screening-history" as ShariaRecordsTab, label: "Screening", count: screenings.length },
            { id: "riba-exposure" as ShariaRecordsTab, label: "Riba", count: ribaExposures.length },
          ]}
          activeId={activeTab}
          onSelect={(id) => onChangeTab(id)}
        />
        <div
          data-floating-icon-bar="true"
          className="pointer-events-auto flex items-center h-[46px] p-1 rounded-full liquid-glass-header-pill shrink-0"
        >
          <div className="relative z-10 flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={onBackToHub}
              title="Kembali ke Semua Modul Syariah"
              aria-label="Kembali ke Semua Modul Syariah"
              className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer aspect-square shrink-0"
            >
              <ArrowLeft size={18} className="shrink-0" />
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={!hasExportable}
              title="Ekspor JSON"
              aria-label="Ekspor JSON"
              className="size-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer aspect-square shrink-0"
            >
              <Download size={18} className="shrink-0" />
            </button>
          </div>
        </div>
      </ShellHeader>

      {/* Header + Dual Data Mode */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
              Sharia Records &amp; Assessments
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {dataMode === "local"
                ? "Data tersimpan lokal di browser ini dan belum tersinkron ke server."
                : "Mode Pratinjau Simulasi sementara di memori; tidak disimpan ke penyimpanan lokal."}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {heading.title}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {heading.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900">
            <button
              type="button"
              onClick={() => setDataMode("local")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                dataMode === "local"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              )}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Data Lokal</span>
            </button>
            <button
              type="button"
              onClick={() => setDataMode("simulation")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                dataMode === "simulation"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              )}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Pratinjau Simulasi</span>
            </button>
          </div>
          {dataMode === "simulation" && (
            <button
              type="button"
              onClick={() => setSim(createShariaRecordsSimulationBundle())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Simulasi</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Pane */}
      {activeTab === "social-contributions" && (
        <SocialContributionPane
          records={socialContributions}
          dataMode={dataMode}
          onUpsert={upsertSocial}
          onDelete={deleteSocial}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "waqf-impact" && (
        <WaqfImpactPane
          programs={waqfPrograms}
          dataMode={dataMode}
          onUpsert={upsertWaqf}
          onDelete={deleteWaqf}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "mudharabah-distribution" && (
        <ProfitSharingPane
          records={profitSharings}
          dataMode={dataMode}
          onUpsert={upsertProfit}
          onDelete={deleteProfit}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "musharakah-capital" && (
        <PartnershipCapitalPane
          partnerships={partnerships}
          dataMode={dataMode}
          onUpsert={upsertPartnership}
          onDelete={deletePartnership}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "takaful-contributions" && (
        <TakafulContributionPane
          entries={takafulContributions}
          dataMode={dataMode}
          onUpsert={upsertTakaful}
          onDelete={deleteTakaful}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "zakat-classification" && (
        <ZakatClassificationPane
          assets={wealthAssets}
          goldPricePerGramIdr={goldPricePerGramIdr}
          dataMode={dataMode}
          onUpsertAsset={upsertWealthAsset}
          onDeleteAsset={deleteWealthAsset}
          onChangeGoldPrice={setGoldPrice}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "screening-history" && (
        <ShariaScreeningPane
          entries={screenings}
          dataMode={dataMode}
          onUpsert={upsertScreening}
          onDelete={deleteScreening}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
      {activeTab === "riba-exposure" && (
        <RibaExposurePane
          items={ribaExposures}
          dataMode={dataMode}
          onUpsert={upsertRiba}
          onDelete={deleteRiba}
          onSwitchToSimulation={() => setDataMode("simulation")}
        />
      )}
    </div>
  );
};

export default ShariaRecordsApp;
