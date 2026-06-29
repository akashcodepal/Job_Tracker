import { discoverLever, verifyLever } from "@/discovery/providers/lever";
import { fetchLeverJobs } from "@/fetchers/lever";
import type { CompanyConfig } from "@/types/company";
import type { DiscoverInput } from "@/types/discovery";
import type { JobProvider } from "@/types/provider";

export class LeverProvider implements JobProvider {
  readonly name = "Lever";
  readonly id = "lever" as const;

  discover(input: DiscoverInput) {
    return discoverLever(input);
  }

  verify(company: CompanyConfig) {
    return verifyLever(company);
  }

  fetch(company: CompanyConfig) {
    return fetchLeverJobs(company);
  }
}
