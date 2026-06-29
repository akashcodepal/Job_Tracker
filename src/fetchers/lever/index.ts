import axios from "axios";
import { resolveApiUrl } from "@/registry/companyConfig";
import type { CompanyConfig } from "@/types/company";
import type { Job } from "@/types/job";
import {
  createJobId,
  inferCountry,
  inferExperienceLevel,
  inferRemote,
  stripHtml,
} from "@/utils/normalize";

interface LeverPosting {
  id: string;
  text: string;
  categories: {
    location?: string;
    team?: string;
    commitment?: string;
    level?: string;
  };
  description: string;
  descriptionPlain?: string;
  hostedUrl: string;
  createdAt: number;
}

export async function fetchLeverJobs(company: CompanyConfig): Promise<Job[]> {
  const url = resolveApiUrl(company);

  const { data } = await axios.get<LeverPosting[]>(url, {
    timeout: 15000,
    headers: { Accept: "application/json" },
  });

  return data.map((posting) => {
    const location = posting.categories?.location ?? "Unknown";
    const description = posting.descriptionPlain ?? stripHtml(posting.description ?? "");

    return {
      id: createJobId(company.company, posting.text, "lever"),
      company: company.company,
      title: posting.text,
      location,
      description,
      applyUrl: posting.hostedUrl,
      source: "lever" as const,
      postedAt: posting.createdAt
        ? new Date(posting.createdAt).toISOString()
        : null,
      remote: inferRemote(location),
      country: inferCountry(location),
      experienceLevel:
        posting.categories?.level ??
        inferExperienceLevel(`${posting.text} ${description}`),
      atsScore: null,
    };
  });
}
