import type { ATSSource } from "./job";

export type SortOption = "score" | "posted_desc" | "posted_asc";
export type PostedWithinDays = 1 | 3 | 5 | 7 | null;

export interface JobFilters {
  search: string;
  company: string | null;
  remote: boolean | null;
  country: string | null;
  experience: string | null;
  ats: ATSSource | null;
  source: ATSSource | null;
  postedWithinDays: PostedWithinDays;
  sortBy: SortOption;
  relevantRolesOnly: boolean;
  highQualityOnly: boolean;
  minAtsScore: number | null;
}

export const DEFAULT_FILTERS: JobFilters = {
  search: "",
  company: null,
  remote: null,
  country: "India",
  experience: null,
  ats: null,
  source: null,
  postedWithinDays: null,
  sortBy: "score",
  relevantRolesOnly: true,
  highQualityOnly: true,
  minAtsScore: null,
};
