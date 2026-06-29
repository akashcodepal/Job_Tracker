import type { Job } from "@/types/job";

const INDIA_LOCATION_HINTS = [
  "india",
  "bangalore",
  "bengaluru",
  "mumbai",
  "hyderabad",
  "pune",
  "gurgaon",
  "gurugram",
  "noida",
  "delhi",
  "new delhi",
  "chennai",
  "kolkata",
  "ahmedabad",
  "jaipur",
  "indore",
  "kochi",
  "cochin",
  "trivandrum",
  "thiruvananthapuram",
  "chandigarh",
  "karnataka",
  "maharashtra",
  "telangana",
  "tamil nadu",
  "haryana",
  "uttar pradesh",
];

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function inferRemote(location: string): boolean {
  const lower = location.toLowerCase();
  return (
    lower.includes("remote") ||
    lower.includes("anywhere") ||
    lower.includes("work from home") ||
    lower.includes("wfh")
  );
}

export function isIndiaLocation(location: string, country: string | null): boolean {
  const haystack = `${location} ${country ?? ""}`.toLowerCase();
  return INDIA_LOCATION_HINTS.some((hint) => haystack.includes(hint));
}

export function inferCountry(location: string): string | null {
  const lower = location.toLowerCase();

  if (isIndiaLocation(location, null)) return "India";
  if (lower.includes("united states") || lower.includes("usa")) return "United States";
  if (lower.includes("united kingdom") || lower.includes(" uk")) return "United Kingdom";
  if (lower.includes("canada")) return "Canada";
  if (lower.includes("singapore")) return "Singapore";
  if (lower.includes("germany")) return "Germany";
  if (lower.includes("ireland")) return "Ireland";
  if (lower.includes("australia")) return "Australia";

  const parts = location.split(/[,|]/).map((p) => p.trim());
  const last = parts[parts.length - 1];
  if (!last || last.toLowerCase().includes("remote")) return null;

  if (last.toLowerCase() === "in") return "India";
  return last;
}

export function inferExperienceLevel(text: string): string | null {
  const lower = text.toLowerCase();
  if (/staff|principal|director|vp|head of/.test(lower)) return "senior";
  if (/senior|sr\.|lead|architect/.test(lower)) return "senior";
  if (/mid[- ]?level|intermediate/.test(lower)) return "mid";
  if (/junior|entry[- ]?level|associate|intern/.test(lower)) return "junior";
  return null;
}

export interface ExperienceDetails {
  experienceLevel: string | null;
  experienceYearsMin: number | null;
  experienceYearsMax: number | null;
  experienceLabel: string | null;
}

export function inferExperienceDetails(text: string): ExperienceDetails {
  const lower = text.toLowerCase();
  const experienceLevel = inferExperienceLevel(text);

  let experienceYearsMin: number | null = null;
  let experienceYearsMax: number | null = null;

  const rangeMatch = lower.match(/(\d+)\s*(?:[-–—]|to)\s*(\d+)\+?\s*(?:years?|yrs?)/);
  const plusMatch = lower.match(/(\d+)\+\s*(?:years?|yrs?)/);
  const minMatch = lower.match(/(?:minimum|min\.?|at least)\s+(\d+)\s*(?:years?|yrs?)/);
  const plainMatch = lower.match(/(\d+)\s*(?:years?|yrs?)\s+(?:of\s+)?(?:relevant\s+)?experience/);

  if (rangeMatch) {
    experienceYearsMin = Number(rangeMatch[1]);
    experienceYearsMax = Number(rangeMatch[2]);
  } else if (plusMatch) {
    experienceYearsMin = Number(plusMatch[1]);
  } else if (minMatch) {
    experienceYearsMin = Number(minMatch[1]);
  } else if (plainMatch) {
    experienceYearsMin = Number(plainMatch[1]);
  }

  const experienceLabel = formatExperienceLabel({
    experienceLevel,
    experienceYearsMin,
    experienceYearsMax,
    experienceLabel: null,
  });

  return {
    experienceLevel,
    experienceYearsMin,
    experienceYearsMax,
    experienceLabel,
  };
}

export function formatExperienceLabel(job: {
  experienceLevel: string | null;
  experienceYearsMin?: number | null;
  experienceYearsMax?: number | null;
  experienceLabel?: string | null;
}): string | null {
  if (job.experienceLabel) return job.experienceLabel;

  if (job.experienceYearsMin !== null && job.experienceYearsMax !== null) {
    return `${job.experienceYearsMin}-${job.experienceYearsMax} yrs`;
  }

  if (job.experienceYearsMin !== null) {
    return `${job.experienceYearsMin}+ yrs`;
  }

  if (job.experienceLevel) {
    const labels: Record<string, string> = {
      junior: "Junior",
      mid: "Mid",
      senior: "Senior",
    };
    return labels[job.experienceLevel] ?? job.experienceLevel;
  }

  return null;
}

export function createJobId(company: string, title: string, source: string): string {
  const slug = `${company}-${title}-${source}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug;
}

export function isPostedToday(postedAt: string | null): boolean {
  if (!postedAt) return false;
  const posted = new Date(postedAt);
  const today = new Date();
  return (
    posted.getFullYear() === today.getFullYear() &&
    posted.getMonth() === today.getMonth() &&
    posted.getDate() === today.getDate()
  );
}

export function computeStats(jobs: Job[]) {
  const scored = jobs.filter((j) => j.atsScore !== null);
  const averageAts =
    scored.length > 0
      ? Math.round(
          scored.reduce((sum, j) => sum + (j.atsScore ?? 0), 0) / scored.length
        )
      : 0;

  return {
    total: jobs.length,
    averageAts,
    remote: jobs.filter((j) => j.remote).length,
    newToday: jobs.filter((j) => isPostedToday(j.postedAt)).length,
  };
}

export function jobMatchesCountry(job: Job, country: string): boolean {
  if (country === "India") {
    return job.country === "India" || isIndiaLocation(job.location, job.country);
  }
  return job.country === country;
}
