export type ShariaRecordsTab =
  | "social-contributions"
  | "waqf-impact"
  | "mudharabah-distribution"
  | "musharakah-capital"
  | "takaful-contributions"
  | "zakat-classification"
  | "screening-history"
  | "riba-exposure";

export type ShariaRecordsDataMode = "local" | "simulation";

// 1. Social Contribution Register (Tabarru' / Hibah / Infaq / Qardh)
export type SocialContractKind = "tabarru" | "hibah" | "infaq" | "qardh";

export interface SocialContributionRecord {
  id: string;
  code: string;
  date: string;
  contractKind: SocialContractKind;
  recipient: string;
  purpose: string;
  amountIdr: number;
  channel: string;
  verified: boolean;
  notes: string;
}

// 2. Waqf Impact Analytics
export type WaqfAssetCategory = "wakaf-uang" | "wakaf-properti" | "wakaf-produktif" | "wakaf-sosial";

export interface WaqfImpactProgram {
  id: string;
  code: string;
  programName: string;
  nazhir: string;
  category: WaqfAssetCategory;
  principalIdr: number;
  distributedSurplusIdr: number;
  beneficiariesCount: number;
  sector: string;
  lastAuditDate: string;
  notes: string;
}

// 3. Mudharabah Profit-Sharing Distribution Record
export type DistributionStatus = "terjadwal" | "dibagikan" | "ditahan-audit";

export interface ProfitSharingRecord {
  id: string;
  code: string;
  period: string;
  ventureName: string;
  shahibulMaal: string;
  mudharib: string;
  netProfitLossIdr: number; // negative = loss (borne by shahibul maal unless negligence)
  shahibulNisbahPct: number; // mudharib pct = 100 - shahibulNisbahPct
  status: DistributionStatus;
  distributionDate: string;
  notes: string;
}

// 4. Musharakah Partnership Capital Tracker
export type PartnershipScheme = "syirkah-inan" | "musyarakah-mutanaqisah" | "syirkah-amwal";

export interface PartnershipCapitalEntry {
  id: string;
  code: string;
  partnershipName: string;
  scheme: PartnershipScheme;
  partnerAName: string;
  partnerACapitalIdr: number;
  partnerBName: string;
  partnerBCapitalIdr: number;
  targetBuyoutIdr: number; // for MMQ buyout tracking (0 if not applicable)
  startDate: string;
  notes: string;
}

// 5. Takaful Contribution Tracker
export type TakafulClaimStatus = "aktif-tanpa-klaim" | "klaim-diproses" | "klaim-cair" | "surplus-dibagikan";

export interface TakafulContributionEntry {
  id: string;
  code: string;
  policyName: string;
  operator: string;
  date: string;
  totalContributionIdr: number;
  tabarruPoolIdr: number;
  ujrahFeeIdr: number;
  investmentPoolIdr: number;
  claimStatus: TakafulClaimStatus;
  notes: string;
}

// 6. Wealth Classification Guide + Local Asset Worksheet
export type ZakatAssetRuleStatus = "wajib-zakat" | "wajib-jika-produktif" | "tidak-wajib" | "pengurang-utang";

export interface ZakatClassificationGuideItem {
  id: string;
  category: string;
  assetName: string;
  ruleStatus: ZakatAssetRuleStatus;
  rateLabel: string;
  haulRequired: boolean;
  fiqhBasis: string;
  practicalNote: string;
}

export interface UserWealthAssetItem {
  id: string;
  name: string;
  guideCategoryId: string;
  classification: ZakatAssetRuleStatus;
  valueIdr: number;
  notes: string;
}

// 7. Sharia Screening History (OJK / DES Quantitative Thresholds)
export interface ShariaScreeningEntry {
  id: string;
  code: string;
  ticker: string;
  issuerName: string;
  sector: string;
  screenDate: string;
  totalAssetsIdr: number;
  interestDebtIdr: number;
  totalRevenueIdr: number;
  nonHalalRevenueIdr: number;
  coreBusinessHalal: boolean;
  notes: string;
}

// 8. Riba Exposure Assessment
export type RibaCategory = "riba-qardh" | "riba-nasiah" | "riba-fadhl" | "denda-keterlambatan";
export type RibaRemediationStatus = "teridentifikasi" | "rencana-hijrah" | "dalam-pelunasan" | "bersih-selesai";

export interface RibaExposureItem {
  id: string;
  code: string;
  facilityName: string;
  institution: string;
  ribaCategory: RibaCategory;
  principalIdr: number;
  interestOrPenaltyIdr: number;
  cleansingAllocatedIdr: number;
  status: RibaRemediationStatus;
  targetExitDate: string;
  mitigationPlan: string;
}
