import type { CompanyConfig } from "@/types/company";
import type { JobProvider } from "@/types/provider";
import { fetchCutshortJobs } from "@/fetchers/indian-boards";

export class CutshortProvider implements JobProvider {
  readonly name = "Cutshort";
  readonly id = "cutshort" as const;

  fetch(company: CompanyConfig) {
    return fetchCutshortJobs(company);
  }
}
