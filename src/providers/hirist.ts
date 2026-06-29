import type { CompanyConfig } from "@/types/company";
import type { JobProvider } from "@/types/provider";
import { fetchHiristJobs } from "@/fetchers/indian-boards";

export class HiristProvider implements JobProvider {
  readonly name = "Hirist";
  readonly id = "hirist" as const;

  fetch(company: CompanyConfig) {
    return fetchHiristJobs(company);
  }
}
