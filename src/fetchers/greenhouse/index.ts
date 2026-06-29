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

interface GreenhouseJob {
  id: number;
  title: string;
  location: { name: string };
  content: string;
  absolute_url: string;
  updated_at: string;
}

export async function fetchGreenhouseJobs(
  company: CompanyConfig
): Promise<Job[]> {
  const url = resolveApiUrl(company);

  const { data } = await axios.get<{ jobs: GreenhouseJob[] }>(url, {
    timeout: 15000,
    headers: { Accept: "application/json" },
  });

  return data.jobs.map((job) => {
    const location = job.location?.name ?? "Unknown";
    const description = stripHtml(job.content ?? "");

    return {
      id: createJobId(company.company, job.title, "greenhouse"),
      company: company.company,
      title: job.title,
      location,
      description,
      applyUrl: job.absolute_url,
      source: "greenhouse" as const,
      postedAt: job.updated_at ?? null,
      remote: inferRemote(location),
      country: inferCountry(location),
      experienceLevel: inferExperienceLevel(`${job.title} ${description}`),
      atsScore: null,
    };
  });
}
