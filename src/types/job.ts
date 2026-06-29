export type ATSSource =
  | "greenhouse"
  | "lever"
  | "workday"
  | "ashby"
  | "smartrecruiters"
  | "linkedin"
  | "naukri"
  | "cutshort"
  | "hirist";

export interface Job {
  id: string;
  company: string;
  /** Config entry that sourced this job (for company filter) */
  boardCompany?: string;
  title: string;
  location: string;
  description: string;
  applyUrl: string;
  source: ATSSource;
  postedAt: string | null;
  remote: boolean;
  country: string | null;
  experienceLevel: string | null;
  experienceYearsMin?: number | null;
  experienceYearsMax?: number | null;
  experienceLabel?: string | null;
  roleScore?: number;
  roleExcluded?: boolean;
  requiredSkills?: string[];
  coreRequiredSkills?: string[];
  atsScore: number | null;
  matchDetails?: MatchDetails;
}

export interface MatchDetails {
  matched: string[];
  missing: string[];
  score: number;
  skillScore: number;
  roleScore: number;
  roleReason: string;
  method: "keyword" | "embedding";
}

export interface JobsResponse {
  jobs: Job[];
  stats: JobStats;
  fetchedAt: string;
  fetchErrors?: string[];
  sourceCounts?: Record<string, number>;
}

export interface JobStats {
  total: number;
  averageAts: number;
  remote: number;
  newToday: number;
}
