import { GovernanceView } from "./GovernanceView";
import { TrustFundView } from "./TrustFundView";
import { HeirAllocationMapView } from "./Phase2Views";
import {
  FamilyConstitutionBuilderView,
  DigitalInheritanceManagerView,
} from "./Phase3Views";
import {
  FinancialLiteracyHubView,
  KidsAllowanceEduView,
  AdvisorConsultationGuideView,
} from "./Phase4Views";

const LEGACY_CATEGORY_DEFAULT: Record<string, string> = {
  cat_pembelajaran: "literacy_hub",
  cat_tatakelola: "governance",
  cat_transfer: "heir_map",
};

export function LegacyView({
  currentTab,
  onBack,
}: {
  currentTab: string;
  onBack: () => void;
  onSelectTab?: (tab: string) => void;
  onUnavailable?: () => void;
}) {
  const rawTab = currentTab || "literacy_hub";
  const activeTab = LEGACY_CATEGORY_DEFAULT[rawTab] || rawTab;

  if (activeTab === "literacy_hub") return <FinancialLiteracyHubView onBack={onBack} />;
  if (activeTab === "kids_allowance") return <KidsAllowanceEduView onBack={onBack} />;
  if (activeTab === "governance") return <GovernanceView onBack={onBack} />;
  if (activeTab === "family_charter")
    return <FamilyConstitutionBuilderView onBack={onBack} />;
  if (activeTab === "trust_fund") return <TrustFundView onBack={onBack} />;
  if (activeTab === "heir_map") return <HeirAllocationMapView onBack={onBack} />;
  if (activeTab === "digital_inheritance")
    return <DigitalInheritanceManagerView onBack={onBack} />;
  if (activeTab === "advisor_guide")
    return <AdvisorConsultationGuideView onBack={onBack} />;

  return <FinancialLiteracyHubView onBack={onBack} />;
}
