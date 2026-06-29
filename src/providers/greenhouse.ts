import type { CompanyConfig } from "@/types/company";
import type { DiscoverInput } from "@/types/discovery";
import type { JobProvider } from "@/types/provider";
import { discoverGreenhouse, verifyGreenhouse } from "@/discovery/providers/greenhouse";
import { fetchGreenhouseJobs } from "@/fetchers/greenhouse";

export class GreenhouseProvider implements JobProvider {
  readonly name = "Greenhouse";
  readonly id = "greenhouse" as const;

  discover(input: DiscoverInput) {
    return discoverGreenhouse(input);
  }

  verify(company: CompanyConfig) {
    return verifyGreenhouse(company);
  }

  fetch(company: CompanyConfig) {
    return fetchGreenhouseJobs(company);
  }
}
