import type { CompanyConfig } from "@/types/company";
import type { JobProvider } from "@/types/provider";
import { fetchLinkedInJobs } from "@/fetchers/linkedin";

export class LinkedInProvider implements JobProvider {
  readonly name = "LinkedIn";
  readonly id = "linkedin" as const;

  fetch(company: CompanyConfig) {
    return fetchLinkedInJobs(company);
  }
}
