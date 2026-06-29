import { discoverWorkday, verifyWorkday } from "@/discovery/providers/workday";
import { fetchWorkdayJobs } from "@/fetchers/workday";
import type { CompanyConfig } from "@/types/company";
import type { DiscoverInput } from "@/types/discovery";
import type { JobProvider } from "@/types/provider";

export class WorkdayProvider implements JobProvider {
  readonly name = "Workday";
  readonly id = "workday" as const;

  discover(input: DiscoverInput) {
    return discoverWorkday(input);
  }

  verify(company: CompanyConfig) {
    return verifyWorkday(company);
  }

  fetch(company: CompanyConfig) {
    return fetchWorkdayJobs(company);
  }
}
