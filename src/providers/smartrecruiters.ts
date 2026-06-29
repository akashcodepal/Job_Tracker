import type { CompanyConfig } from "@/types/company";
import type { JobProvider } from "@/types/provider";
import { fetchSmartRecruitersJobs } from "@/fetchers/smartrecruiters";

export class SmartRecruitersProvider implements JobProvider {
  readonly name = "SmartRecruiters";
  readonly id = "smartrecruiters" as const;

  fetch(company: CompanyConfig) {
    return fetchSmartRecruitersJobs(company);
  }
}
