import { CreditData } from "./types";
import {
  DYNAMIC_RUNTIME_TIMESTAMP_FIELDS,
  loadSanitizedLocalCollection,
} from "@/core/legacySeed";
import { LEGACY_CREDIT_SEED_FINGERPRINTS } from "./legacySeedFingerprints";

export const STORAGE_CREDIT_KEY = "wira_credit_facilities_v1";

export const DEFAULT_CREDIT_PRESETS: CreditData[] = [];

export function getInitialCreditData(): CreditData[] {
  return loadSanitizedLocalCollection<CreditData>(
    STORAGE_CREDIT_KEY,
    LEGACY_CREDIT_SEED_FINGERPRINTS.credits,
    DYNAMIC_RUNTIME_TIMESTAMP_FIELDS,
  );
}

export function saveCreditData(data: CreditData[]) {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_CREDIT_KEY, JSON.stringify(data));
    } catch {}
  }
}

// Backward compatibility alias
export const dummyCreditData = DEFAULT_CREDIT_PRESETS;

