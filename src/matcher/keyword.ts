import type { Job, MatchDetails } from "@/types/job";
import type { ParsedResume } from "@/types/resume";
import { resumeHasSkill } from "@/utils/skills";
import {
  extractCoreRequiredSkillsFromText,
  extractRequiredSkillsFromText,
} from "@/utils/jobKeywords";
import { computeRoleMatch, MIN_ROLE_SCORE } from "@/utils/roleMatch";

export function getJobCoreRequiredSkills(job: Job): string[] {
  if (job.coreRequiredSkills && job.coreRequiredSkills.length > 0) {
    return job.coreRequiredSkills;
  }
  return extractCoreRequiredSkillsFromText(
    `${job.title}\n${job.description}`
  );
}

export function getJobRequiredSkills(job: Job): string[] {
  if (job.requiredSkills && job.requiredSkills.length > 0) {
    return job.requiredSkills;
  }
  return extractRequiredSkillsFromText(`${job.title}\n${job.description}`);
}

export function scoreJobWithKeywords(
  job: Job,
  resume: ParsedResume
): MatchDetails {
  const role = computeRoleMatch(job.title, job.description);
  const coreSkills = getJobCoreRequiredSkills(job);

  if (role.excluded || role.score < MIN_ROLE_SCORE) {
    return {
      matched: [],
      missing: coreSkills,
      score: 0,
      skillScore: 0,
      roleScore: role.score,
      roleReason: role.reason,
      method: "keyword",
    };
  }

  if (coreSkills.length === 0) {
    const penalizedScore = Math.round(role.score * 0.15);
    return {
      matched: [],
      missing: [],
      score: penalizedScore,
      skillScore: 0,
      roleScore: role.score,
      roleReason: `${role.reason} · No core frontend skills in listing`,
      method: "keyword",
    };
  }

  const matched: string[] = [];
  const missing: string[] = [];

  for (const skill of coreSkills) {
    if (resumeHasSkill(resume.skills, skill)) {
      matched.push(skill);
    } else {
      missing.push(skill);
    }
  }

  const skillScore = Math.round((matched.length / coreSkills.length) * 100);
  const score = Math.round((skillScore * role.score) / 100);

  return {
    matched,
    missing,
    score,
    skillScore,
    roleScore: role.score,
    roleReason: role.reason,
    method: "keyword",
  };
}

export function scoreJobsWithKeywordMatcher(
  jobs: Job[],
  resume: ParsedResume
): Job[] {
  return jobs.map((job) => {
    const requiredSkills = getJobRequiredSkills(job);
    const coreRequiredSkills = getJobCoreRequiredSkills(job);
    const role = computeRoleMatch(job.title, job.description);
    const details = scoreJobWithKeywords(job, resume);
    return {
      ...job,
      requiredSkills,
      coreRequiredSkills,
      roleScore: role.score,
      roleExcluded: role.excluded,
      atsScore: details.score,
      matchDetails: details,
    };
  });
}

export function applyRoleOnlyEnrichment(jobs: Job[]): Job[] {
  return jobs.map((job) => {
    const role = computeRoleMatch(job.title, job.description);
    return {
      ...job,
      roleScore: role.score,
      roleExcluded: role.excluded,
      atsScore: job.atsScore,
    };
  });
}

/** Combine embedding similarity with role + keyword gating */
export function finalizeEmbeddingScore(
  job: Job,
  embeddingScore: number,
  keywordDetails: MatchDetails
): MatchDetails {
  const role = computeRoleMatch(job.title, job.description);

  if (role.excluded || role.score < MIN_ROLE_SCORE) {
    return {
      ...keywordDetails,
      score: 0,
      skillScore: embeddingScore,
      roleScore: role.score,
      roleReason: role.reason,
      method: "embedding",
    };
  }

  const score = Math.round((embeddingScore * role.score) / 100);

  return {
    ...keywordDetails,
    score,
    skillScore: embeddingScore,
    roleScore: role.score,
    roleReason: role.reason,
    method: "embedding",
  };
}
