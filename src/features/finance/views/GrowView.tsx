import {
  AssetAllocationVisualizerView,
  CompoundingDcaCalculatorView,
} from "./Phase2Views";

const GROW_CATEGORY_DEFAULT: Record<string, string> = {
  cat_alokasi: "alloc_visual",
  cat_bunga: "compounding_dca",
};

export function GrowView({
  currentTab,
  onBack,
}: {
  currentTab: string;
  onBack: () => void;
  onSelectTab?: (tab: string) => void;
  onUnavailable?: () => void;
}) {
  const rawTab = currentTab || "alloc_visual";
  const activeTab = GROW_CATEGORY_DEFAULT[rawTab] || rawTab;

  if (activeTab === "alloc_visual") return <AssetAllocationVisualizerView onBack={onBack} />;
  if (activeTab === "compounding_dca")
    return <CompoundingDcaCalculatorView onBack={onBack} />;

  return <AssetAllocationVisualizerView onBack={onBack} />;
}
