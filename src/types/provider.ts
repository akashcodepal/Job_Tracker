import type { CompanyConfig } from "./company";
import type { DiscoverInput, DiscoverResult, VerifyResult } from "./discovery";
import type { Job, ATSSource } from "./job";

export type ProviderId = ATSSource;

export interface JobProvider {
  readonly id: ProviderId;
  readonly name: string;
  /** Onboarding — detect endpoints from a careers URL or company name */
  discover?(input: DiscoverInput): Promise<DiscoverResult>;
  /** Onboarding — re-check an existing registry entry */
  verify?(company: CompanyConfig): Promise<VerifyResult>;
  /** Runtime — fetch jobs using verified registry entry */
  fetch(company: CompanyConfig): Promise<Job[]>;
}

export interface FetchResult {
  company: string;
  provider: ProviderId;
  jobs: Job[];
  error?: string;
}
