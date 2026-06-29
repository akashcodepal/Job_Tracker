import type { JobFilters, SortOption } from "@/types/filters";
import type { Job } from "@/types/job";
import { MIN_ROLE_SCORE } from "@/utils/roleMatch";
import { jobMatchesCountry } from "@/utils/normalize";

export function filterJobs(jobs: Job[], filters: JobFilters): Job[] {
  return jobs.filter((job) => {
    if (filters.relevantRolesOnly) {
      if (job.roleExcluded) return false;
      if ((job.roleScore ?? 0) < MIN_ROLE_SCORE) return false;
    }

    if (filters.highQualityOnly && !isHighQualityJob(job)) return false;

    if (filters.minAtsScore !== null && job.atsScore !== null) {
      if (job.atsScore < filters.minAtsScore) return false;
    } else if (filters.minAtsScore !== null && job.atsScore === null) {
      return false;
    }

    if (filters.company) {
      const q = filters.company.toLowerCase();
      const company = job.company.toLowerCase();
      const board = (job.boardCompany ?? "").toLowerCase();
      if (!company.includes(q) && !board.includes(q)) return false;
    }

    if (filters.remote !== null && job.remote !== filters.remote) return false;
    if (filters.country && !jobMatchesCountry(job, filters.country)) return false;
    if (filters.experience && job.experienceLevel !== filters.experience)
      return false;
    if (filters.ats && job.source !== filters.ats) return false;
    if (filters.source && job.source !== filters.source) return false;
    if (filters.postedWithinDays !== null) {
      if (!job.postedAt) return false;
      const posted = new Date(job.postedAt);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - filters.postedWithinDays);
      if (posted < cutoff) return false;
    }
    return true;
  });
}

function isHighQualityJob(job: Job): boolean {
  const roleScore = job.roleScore ?? 0;
  const coreSkills = job.coreRequiredSkills?.length ?? 0;

  if (roleScore < MIN_ROLE_SCORE) return false;

  // Strong title match (frontend/react/etc.)
  if (roleScore >= 35) return true;

  // Description-backed relevance: at least one core frontend skill
  if (coreSkills >= 1) return true;

  return false;
}

export function searchJobs(jobs: Job[], query: string): Job[] {
  if (!query.trim()) return jobs;

  const terms = query.toLowerCase().split(/\s+/);

  return jobs.filter((job) => {
    const haystack = [
      job.title,
      job.company,
      job.boardCompany ?? "",
      job.description,
      job.location,
      ...(job.requiredSkills ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export function sortJobs(jobs: Job[], sortBy: SortOption): Job[] {
  return [...jobs].sort((a, b) => {
    if (sortBy === "score") {
      const scoreA = a.atsScore ?? -1;
      const scoreB = b.atsScore ?? -1;
      if (scoreB !== scoreA) return scoreB - scoreA;
      const roleA = a.roleScore ?? 0;
      const roleB = b.roleScore ?? 0;
      if (roleB !== roleA) return roleB - roleA;
      return comparePostedDesc(a, b);
    }

    if (sortBy === "posted_desc") return comparePostedDesc(a, b);
    return comparePostedAsc(a, b);
  });
}

function comparePostedDesc(a: Job, b: Job): number {
  const dateA = a.postedAt ? new Date(a.postedAt).getTime() : 0;
  const dateB = b.postedAt ? new Date(b.postedAt).getTime() : 0;
  return dateB - dateA;
}

function comparePostedAsc(a: Job, b: Job): number {
  const dateA = a.postedAt ? new Date(a.postedAt).getTime() : 0;
  const dateB = b.postedAt ? new Date(b.postedAt).getTime() : 0;
  return dateA - dateB;
}

/** @deprecated Use sortJobs with sortBy option */
export function sortJobsByScore(jobs: Job[]): Job[] {
  return sortJobs(jobs, "score");
}

export function getUniqueCountries(jobs: Job[]): string[] {
  const countries = new Set<string>(["India"]);
  for (const job of jobs) {
    if (job.country) countries.add(job.country);
  }
  return Array.from(countries).sort((a, b) => {
    if (a === "India") return -1;
    if (b === "India") return 1;
    return a.localeCompare(b);
  });
}

export function getUniqueSources(jobs: Job[]): Job["source"][] {
  return Array.from(new Set(jobs.map((j) => j.source))).sort();
}

export function getUniqueCompanies(jobs: Job[]): string[] {
  const companies = new Set<string>();
  for (const job of jobs) {
    if (job.company) companies.add(job.company);
    if (job.boardCompany) companies.add(job.boardCompany);
  }
  return Array.from(companies).sort((a, b) => a.localeCompare(b));
}

export const SOURCE_LABELS: Record<Job["source"], string> = {
  greenhouse: "Greenhouse",
  lever: "Lever",
  workday: "Workday",
  ashby: "Ashby",
  smartrecruiters: "SmartRecruiters",
  linkedin: "LinkedIn",
  naukri: "Naukri",
  cutshort: "Cutshort",
  hirist: "Hirist",
};

/** Platforms we actively fetch — always shown in the filter dropdown. */
export const ACTIVE_PLATFORMS: Job["source"][] = [
  "linkedin",
  "greenhouse",
  "lever",
  "workday",
];

export function getSourceCounts(jobs: Job[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const job of jobs) {
    counts[job.source] = (counts[job.source] ?? 0) + 1;
  }
  return counts;
}

export function getPlatformFilterOptions(
  jobs: Job[]
): { source: Job["source"]; label: string; count: number }[] {
  const counts = getSourceCounts(jobs);

  const options = ACTIVE_PLATFORMS.map((source) => ({
    source,
    label: SOURCE_LABELS[source],
    count: counts[source] ?? 0,
  }));

  for (const source of getUniqueSources(jobs)) {
    if (!ACTIVE_PLATFORMS.includes(source)) {
      options.push({
        source,
        label: SOURCE_LABELS[source] ?? source,
        count: counts[source] ?? 0,
      });
    }
  }

  return options;
}
