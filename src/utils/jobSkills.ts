import type { Job } from "@/types/job";
import {
  extractCoreRequiredSkillsFromText,
  extractRequiredSkillsFromText,
} from "@/utils/jobKeywords";
import { computeRoleMatch } from "@/utils/roleMatch";
import { inferExperienceDetails } from "@/utils/normalize";

export function enrichJobWithRequiredSkills(job: Job): Job {
  const text = `${job.title}\n${job.description}`;
  const requiredSkills = extractRequiredSkillsFromText(text);
  const coreRequiredSkills = extractCoreRequiredSkillsFromText(text);
  const role = computeRoleMatch(job.title, job.description);
  const experience = inferExperienceDetails(text);

  return {
    ...job,
    requiredSkills,
    coreRequiredSkills,
    roleScore: role.score,
    roleExcluded: role.excluded,
    experienceLevel: job.experienceLevel ?? experience.experienceLevel,
    experienceYearsMin: experience.experienceYearsMin,
    experienceYearsMax: experience.experienceYearsMax,
    experienceLabel: experience.experienceLabel,
  };
}

export function enrichJobsWithRequiredSkills(jobs: Job[]): Job[] {
  return jobs.map(enrichJobWithRequiredSkills);
}
