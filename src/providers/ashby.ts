import { discoverAshby, verifyAshby } from "@/discovery/providers/ashby";
import { fetchAshbyJobs } from "@/fetchers/ashby";
import type { CompanyConfig } from "@/types/company";
import type { DiscoverInput } from "@/types/discovery";
import type { JobProvider } from "@/types/provider";

export class AshbyProvider implements JobProvider {
  readonly name = "Ashby";
  readonly id = "ashby" as const;

  discover(input: DiscoverInput) {
    return discoverAshby(input);
  }

  verify(company: CompanyConfig) {
    return verifyAshby(company);
  }

  fetch(company: CompanyConfig) {
    return fetchAshbyJobs(company);
  }
}
