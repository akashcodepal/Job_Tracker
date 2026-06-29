import type { CompanyConfig } from "./company";
import type { ProviderId } from "./provider";

export type DiscoveryStatus = "verified" | "needs_manual_review" | "failed";

export interface DiscoverInput {
  company: string;
  /** Known careers page URL — skips auto-detection */
  careerUrl?: string;
  /** Board slug hint for Greenhouse/Lever/Ashby */
  slug?: string;
}

export interface DiscoverResult {
  company: string;
  provider: ProviderId | null;
  status: DiscoveryStatus;
  careerUrl: string | null;
  apiUrl: string | null;
  board: string | null;
  jobCount: number;
  verified: boolean;
  verifiedAt: string | null;
  config: CompanyConfig | null;
  notes: string[];
  error?: string;
}

export interface VerifyResult {
  company: string;
  provider: ProviderId;
  status: DiscoveryStatus;
  reachable: boolean;
  jobCount: number;
  verified: boolean;
  verifiedAt: string;
  error?: string;
}
