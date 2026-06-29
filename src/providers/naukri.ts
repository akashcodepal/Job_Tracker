import type { CompanyConfig } from "@/types/company";
import type { JobProvider } from "@/types/provider";
import { fetchNaukriJobs } from "@/fetchers/indian-boards";

export class NaukriProvider implements JobProvider {
  readonly name = "Naukri";
  readonly id = "naukri" as const;

  fetch(company: CompanyConfig) {
    return fetchNaukriJobs(company);
  }
}
