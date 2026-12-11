import { InsuranceGapAnalysisView } from "./Phase2Views";
import {
  DocumentVaultView,
  VehiclePropertyInsuranceTrackerView,
  SinkingFundView,
} from "./Phase3Views";

const SURETY_CATEGORY_DEFAULT: Record<string, string> = {
  cat_kepatuhan: "doc_vault",
  cat_publik: "vehicle_property",
  cat_asuransi: "insurance_gap",
  cat_dana: "sinking_fund",
  cat_proteksi: "doc_vault",
};

export function SuretyView({
  currentTab,
  onBack,
}: {
  currentTab: string;
  onBack: () => void;
  onSelectTab?: (tab: string) => void;
  onUnavailable?: () => void;
}) {
  const rawTab = currentTab || "doc_vault";
  const activeTab = SURETY_CATEGORY_DEFAULT[rawTab] || rawTab;

  if (activeTab === "insurance_gap") return <InsuranceGapAnalysisView onBack={onBack} />;
  if (activeTab === "doc_vault") return <DocumentVaultView onBack={onBack} />;
  if (activeTab === "vehicle_property")
    return <VehiclePropertyInsuranceTrackerView onBack={onBack} />;
  if (activeTab === "sinking_fund") return <SinkingFundView onBack={onBack} />;

  return <DocumentVaultView onBack={onBack} />;
}
