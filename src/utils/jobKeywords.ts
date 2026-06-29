import {
  extractCatalogSkillsFromText,
  isCoreSkill,
} from "@/utils/skills";

/** Skills excluded from job listing keyword detection (too ambiguous or noisy). */
const EXCLUDED_JOB_SKILLS = new Set([
  "Accessibility",
  "A11y",
  "WCAG",
  "Accessibility (WCAG)",
]);

function filterJobSkills(skills: string[]): string[] {
  return skills.filter((skill) => !EXCLUDED_JOB_SKILLS.has(skill));
}

/** All skills detected in a job description (catalog-only — no prose token extraction). */
export function extractRequiredSkillsFromText(text: string): string[] {
  return filterJobSkills(extractCatalogSkillsFromText(text));
}

/** Core frontend skills only — used for ATS scoring (excludes Git, Agile, etc.). */
export function extractCoreRequiredSkillsFromText(text: string): string[] {
  return extractRequiredSkillsFromText(text).filter(isCoreSkill);
}
