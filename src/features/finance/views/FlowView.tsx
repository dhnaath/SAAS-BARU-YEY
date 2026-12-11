import { EmiCalculatorView } from "../components/EmiCalculatorView";
import { HomeView as CreditCardDashboard } from "../components/HomeView";
import { DebtManagerView } from "./DebtManagerView";
import { DebtSnowballAvalancheView, CashflowForecastView } from "./Phase2Views";
import { TaxLossHarvestingView } from "./Phase3Views";
import { SplitBillView } from "./Phase4Views";

const FLOW_CATEGORY_DEFAULT: Record<string, string> = {
  cat_liabilitas: "liability",
  cat_pengeluaran: "cashflow_forecast",
  cat_kredit: "liquidity",
  cat_pajak: "tax_harvesting",
  monthly_burden: "emi_calculator",
};

export function FlowView({
  currentTab,
  onBack,
  onNavigate,
}: {
  currentTab: string;
  onBack: () => void;
  onSelectTab?: (tab: string) => void;
  onNavigate: (view: string) => void;
  onUnavailable?: () => void;
}) {
  const rawTab = currentTab || "liability";
  const activeTab = FLOW_CATEGORY_DEFAULT[rawTab] || rawTab;

  if (activeTab === "liability") return <DebtManagerView onBack={onBack} />;
  if (activeTab === "liquidity") {
    return (
      <CreditCardDashboard
        onNavigate={onNavigate}
        onBack={onBack}
        fixedTab="debit"
        customTitle="Likuiditas & Aset Lancar"
        onEditDebt={() => {}}
      />
    );
  }
  if (activeTab === "snowball") return <DebtSnowballAvalancheView onBack={onBack} />;
  if (activeTab === "cashflow_forecast") return <CashflowForecastView onBack={onBack} />;
  if (activeTab === "split_bill") return <SplitBillView onBack={onBack} />;
  if (activeTab === "tax_harvesting") return <TaxLossHarvestingView onBack={onBack} />;
  if (activeTab === "emi_calculator") return <EmiCalculatorView onBack={onBack} />;

  return <DebtManagerView onBack={onBack} />;
}
