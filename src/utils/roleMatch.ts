import profile from "@/config/profile.json";
import { extractCoreRequiredSkillsFromText } from "@/utils/jobKeywords";

export interface RoleMatchResult {
  score: number;
  excluded: boolean;
  matchedKeywords: string[];
  reason: string;
}

interface TitleKeyword {
  keyword: string;
  weight: number;
}

const targetKeywords = profile.targetTitleKeywords as TitleKeyword[];
const excludeKeywords = profile.excludeTitleKeywords as string[];
export const MIN_ROLE_SCORE = profile.minRoleScore as number;

function applyDescriptionBoost(
  titleResult: RoleMatchResult,
  description: string
): RoleMatchResult {
  if (titleResult.excluded || !description.trim()) return titleResult;
  if (titleResult.score >= MIN_ROLE_SCORE) return titleResult;

  const coreInDesc = extractCoreRequiredSkillsFromText(description);
  if (coreInDesc.length === 0) return titleResult;

  if (coreInDesc.length >= 2) {
    const descScore = Math.min(100, 32 + coreInDesc.length * 8);
    return {
      score: Math.max(titleResult.score, descScore),
      excluded: false,
      matchedKeywords: coreInDesc.slice(0, 5),
      reason: `Generic title, but description mentions: ${coreInDesc.join(", ")}`,
    };
  }

  return {
    score: Math.max(titleResult.score, 28),
    excluded: false,
    matchedKeywords: coreInDesc,
    reason: `Generic title, but description mentions: ${coreInDesc[0]}`,
  };
}

export function computeRoleMatch(
  title: string,
  description = ""
): RoleMatchResult {
  const lower = title.toLowerCase();

  for (const exclude of excludeKeywords) {
    if (lower.includes(exclude.toLowerCase())) {
      return {
        score: 0,
        excluded: true,
        matchedKeywords: [],
        reason: `Excluded: "${exclude}" role`,
      };
    }
  }

  const matchedKeywords: string[] = [];
  let score = 0;

  for (const { keyword, weight } of targetKeywords) {
    if (lower.includes(keyword.toLowerCase())) {
      matchedKeywords.push(keyword);
      score += weight;
    }
  }

  score = Math.min(100, score);

  const titleResult: RoleMatchResult =
    score === 0
      ? {
          score: 0,
          excluded: false,
          matchedKeywords: [],
          reason: "No target role keywords in title",
        }
      : {
          score,
          excluded: false,
          matchedKeywords,
          reason: `Title match: ${matchedKeywords.join(", ")}`,
        };

  return applyDescriptionBoost(titleResult, description);
}

export function isRelevantRole(
  title: string,
  description = "",
  minScore = MIN_ROLE_SCORE
): boolean {
  const result = computeRoleMatch(title, description);
  if (result.excluded) return false;
  return result.score >= minScore;
}

import { formatExperienceLabel } from "@/utils/normalize";

export function formatExperienceLevel(level: string | null): string {
  if (!level) return "—";
  const labels: Record<string, string> = {
    junior: "Junior",
    mid: "Mid",
    senior: "Senior",
  };
  return labels[level] ?? level;
}

export function formatJobExperience(job: {
  experienceLabel?: string | null;
  experienceLevel: string | null;
  experienceYearsMin?: number | null;
  experienceYearsMax?: number | null;
}): string {
  return (
    formatExperienceLabel(job) ??
    formatExperienceLevel(job.experienceLevel) ??
    "—"
  );
}
