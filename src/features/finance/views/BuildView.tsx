import { FinancialReportsView } from "./Phase2Views";
import { PersonalCapTableView, DemographicBenchmarkView } from "./Phase3Views";

const BUILD_CATEGORY_DEFAULT: Record<string, string> = {
  cat_jaringan: "cap_table",
  cat_kekayaan: "demographic_benchmark",
  cat_pembukuan: "reports",
};

export function BuildView({
  currentTab,
  onBack,
}: {
  currentTab: string;
  onBack: () => void;
  onSelectTab?: (tab: string) => void;
  onUnavailable?: () => void;
}) {
  const rawTab = currentTab || "reports";
  const activeTab = BUILD_CATEGORY_DEFAULT[rawTab] || rawTab;

  if (activeTab === "cap_table") return <PersonalCapTableView onBack={onBack} />;
  if (activeTab === "demographic_benchmark")
    return <DemographicBenchmarkView onBack={onBack} />;
  if (activeTab === "reports") return <FinancialReportsView onBack={onBack} />;

  return <FinancialReportsView onBack={onBack} />;
}
