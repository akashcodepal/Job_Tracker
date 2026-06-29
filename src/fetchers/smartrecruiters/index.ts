import axios from "axios";
import type { CompanyConfig } from "@/types/company";
import type { Job } from "@/types/job";
import {
  createJobId,
  inferCountry,
  inferExperienceLevel,
  inferRemote,
  stripHtml,
} from "@/utils/normalize";

interface SmartRecruitersPosting {
  id: string;
  name: string;
  location: { city?: string; country?: string; remote?: boolean };
  jobAd?: { sections?: { text?: string; title?: string }[] };
  refNumber?: string;
  releasedDate?: string;
  applyUrl?: string;
}

interface SmartRecruitersResponse {
  content: SmartRecruitersPosting[];
}

export async function fetchSmartRecruitersJobs(
  company: CompanyConfig
): Promise<Job[]> {
  const url = `https://api.smartrecruiters.com/v1/companies/${company.board}/postings`;

  const { data } = await axios.get<SmartRecruitersResponse>(url, {
    timeout: 15000,
    headers: { Accept: "application/json" },
  });

  return data.content.map((posting) => {
    const city = posting.location?.city ?? "";
    const country = posting.location?.country ?? "";
    const location =
      [city, country].filter(Boolean).join(", ") || "Unknown";
    const sections = posting.jobAd?.sections ?? [];
    const description = stripHtml(
      sections.map((s) => s.text ?? "").join("\n")
    );
    const applyUrl =
      posting.applyUrl ??
      `https://jobs.smartrecruiters.com/${company.board}/${posting.id}`;

    return {
      id: createJobId(company.company, posting.name, "smartrecruiters"),
      company: company.company,
      title: posting.name,
      location,
      description,
      applyUrl,
      source: "smartrecruiters" as const,
      postedAt: posting.releasedDate ?? null,
      remote: posting.location?.remote ?? inferRemote(location),
      country: country || inferCountry(location),
      experienceLevel: inferExperienceLevel(`${posting.name} ${description}`),
      atsScore: null,
    };
  });
}
