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

interface AshbyJob {
  id: string;
  title: string;
  location: string;
  descriptionHtml: string;
  jobUrl: string;
  publishedAt: string;
  isRemote: boolean;
}

interface AshbyResponse {
  jobs: AshbyJob[];
}

export async function fetchAshbyJobs(company: CompanyConfig): Promise<Job[]> {
  const url = resolveApiUrl(company);

  const { data } = await axios.get<AshbyResponse>(url, {
    timeout: 15000,
    headers: { Accept: "application/json" },
  });

  return data.jobs.map((job) => {
    const location = job.location ?? "Unknown";
    const description = stripHtml(job.descriptionHtml ?? "");

    return {
      id: createJobId(company.company, job.title, "ashby"),
      company: company.company,
      title: job.title,
      location,
      description,
      applyUrl: job.jobUrl,
      source: "ashby" as const,
      postedAt: job.publishedAt ?? null,
      remote: job.isRemote || inferRemote(location),
      country: inferCountry(location),
      experienceLevel: inferExperienceLevel(`${job.title} ${description}`),
      atsScore: null,
    };
  });
}
