export interface SkillDefinition {
  name: string;
  aliases: string[];
}

/** Frontend-focused skill catalog. Edit this file to tune matching for your profile. */
export const FRONTEND_SKILL_CATALOG: SkillDefinition[] = [
  { name: "JavaScript", aliases: ["JS", "ECMAScript", "ES6", "ES2015"] },
  { name: "TypeScript", aliases: ["TS"] },
  { name: "React", aliases: ["React.js", "ReactJS", "React JS"] },
  { name: "Next.js", aliases: ["NextJS", "Next JS"] },
  { name: "Redux", aliases: [] },
  { name: "Redux Toolkit", aliases: ["RTK"] },
  { name: "React Context", aliases: ["Context API"] },
  { name: "React Query", aliases: ["TanStack Query", "TanStack React Query"] },
  { name: "React Router", aliases: [] },
  { name: "React Hook Form", aliases: ["RHF"] },
  { name: "Material UI", aliases: ["MUI", "Material-UI", "MaterialUI"] },
  { name: "Chakra UI", aliases: ["ChakraUI"] },
  { name: "Tailwind CSS", aliases: ["TailwindCSS", "Tailwind"] },
  { name: "HTML5", aliases: ["HTML"] },
  { name: "CSS3", aliases: ["CSS"] },
  { name: "SASS", aliases: ["SCSS", "SASS/SCSS", "Sass"] },
  { name: "Storybook", aliases: [] },
  { name: "Vue", aliases: ["Vue.js", "VueJS"] },
  { name: "Angular", aliases: [] },
  { name: "Node.js", aliases: ["NodeJS", "Node JS", "Node"] },
  { name: "Express", aliases: ["Express.js"] },
  { name: "GraphQL", aliases: [] },
  { name: "REST", aliases: ["REST API", "REST APIs", "REST API Integration"] },
  { name: "Webpack", aliases: [] },
  { name: "Vite", aliases: [] },
  { name: "Jest", aliases: [] },
  { name: "Unit Testing", aliases: ["Unit Tests"] },
  { name: "Testing Library", aliases: ["React Testing Library", "RTL"] },
  { name: "Cypress", aliases: [] },
  { name: "Playwright", aliases: [] },
  { name: "Lighthouse", aliases: [] },
  { name: "Core Web Vitals", aliases: ["CWV", "Web Vitals"] },
  { name: "Lexical", aliases: ["Lexical Rich Text Editor", "Lexical Editor"] },
  { name: "CI/CD", aliases: ["CICD", "Continuous Integration"] },
  { name: "Git", aliases: [] },
  { name: "Azure DevOps", aliases: ["ADO", "Azure Pipelines"] },
  { name: "GitHub Actions", aliases: [] },
  { name: "Agile", aliases: [] },
  { name: "Scrum", aliases: [] },
  { name: "Figma", aliases: [] },
  { name: "Docker", aliases: [] },
  { name: "AWS", aliases: ["Amazon Web Services"] },
  { name: "Azure", aliases: ["Microsoft Azure"] },
  { name: "Microservices", aliases: [] },
  { name: "Web Performance", aliases: ["Performance Optimization"] },
  { name: "SEO", aliases: [] },
  { name: "Responsive Design", aliases: ["Mobile First", "Mobile-First"] },
  { name: "Design Systems", aliases: ["Component Library"] },
  { name: "Zustand", aliases: [] },
  { name: "MobX", aliases: [] },
  { name: "Styled Components", aliases: [] },
  { name: "Emotion", aliases: ["CSS-in-JS"] },
  { name: "Framer Motion", aliases: [] },
  { name: "Three.js", aliases: ["ThreeJS"] },
  { name: "D3.js", aliases: ["D3"] },
  { name: "PWA", aliases: ["Progressive Web App", "Progressive Web Apps"] },
  { name: "WebSockets", aliases: ["WebSocket"] },
  { name: "npm", aliases: [] },
  { name: "pnpm", aliases: [] },
  { name: "yarn", aliases: [] },
  { name: "ESLint", aliases: [] },
  { name: "Prettier", aliases: [] },
  { name: "Babel", aliases: [] },
  { name: "SWC", aliases: [] },
  { name: "Turbopack", aliases: [] },
  { name: "Monorepo", aliases: ["Turborepo", "Nx", "Lerna"] },
];

/** Flat list of canonical skill names (for backward compatibility). */
export const SKILL_KEYWORDS = FRONTEND_SKILL_CATALOG.map((s) => s.name);

interface CompiledSkill {
  name: string;
  terms: string[];
  regex: RegExp;
}

let compiledCatalog: CompiledSkill[] | null = null;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildTermRegex(term: string): RegExp {
  const escaped = escapeRegex(term).replace(/\s+/g, "\\s+");
  if (/^[\w.+#+\-/]+$/.test(term) && !term.includes("/")) {
    return new RegExp(`(?:^|[\\s|,/(])${escaped}(?:$|[\\s|,.)\\];/])`, "i");
  }
  return new RegExp(escaped, "i");
}

function getCompiledCatalog(): CompiledSkill[] {
  if (compiledCatalog) return compiledCatalog;

  compiledCatalog = FRONTEND_SKILL_CATALOG.map((skill) => {
    const terms = [skill.name, ...skill.aliases];
    const regex = new RegExp(
      terms.map((t) => buildTermRegex(t).source).join("|"),
      "i"
    );
    return { name: skill.name, terms, regex };
  });

  return compiledCatalog;
}

const ALIAS_TO_CANONICAL = new Map<string, string>(
  FRONTEND_SKILL_CATALOG.flatMap((skill) =>
    [skill.name, ...skill.aliases].map((term) => [
      term.toLowerCase().trim(),
      skill.name,
    ])
  )
);

export function normalizeSkillName(raw: string): string | null {
  const key = raw.trim().toLowerCase();
  if (!key) return null;
  return ALIAS_TO_CANONICAL.get(key) ?? null;
}

/** Match only known catalog skills — safe for job descriptions (no prose token fallback). */
export function extractCatalogSkillsFromText(text: string): string[] {
  const found = new Map<string, string>();

  for (const skill of getCompiledCatalog()) {
    if (skill.regex.test(text)) {
      found.set(skill.name.toLowerCase(), skill.name);
    }
  }

  return Array.from(found.values()).sort((a, b) => a.localeCompare(b));
}

/** Resume parsing: catalog match + explicit pipe-separated skill lines from skill sections. */
export function extractSkillsFromText(text: string): string[] {
  const found = new Map<string, string>();

  for (const skill of extractCatalogSkillsFromText(text)) {
    found.set(skill.toLowerCase(), skill);
  }

  for (const line of extractSkillSectionLines(text)) {
    for (const token of splitSkillLine(line)) {
      const normalized = normalizeSkillName(token);
      if (normalized) {
        found.set(normalized.toLowerCase(), normalized);
      }
    }
  }

  return Array.from(found.values()).sort((a, b) => a.localeCompare(b));
}

/** Generic skills that appear in many non-frontend roles — excluded from ATS skill scoring. */
export const GENERIC_SKILL_NAMES = new Set([
  "Git",
  "Agile",
  "Scrum",
  "CI/CD",
  "REST",
  "Azure",
  "AWS",
  "Docker",
  "Azure DevOps",
  "GitHub Actions",
  "Microservices",
  "Figma",
  "npm",
  "pnpm",
  "yarn",
  "ESLint",
  "Prettier",
  "Babel",
  "Node.js",
  "Express",
  "GraphQL",
]);

export function isCoreSkill(skill: string): boolean {
  const canonical = normalizeSkillName(skill) ?? skill;
  return !GENERIC_SKILL_NAMES.has(canonical);
}

function extractSkillSectionLines(text: string): string[] {
  const lines = text.split(/\r?\n/);
  const sectionLines: string[] = [];
  let inSkillsSection = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inSkillsSection) break;
      continue;
    }

    if (/^(technical\s+)?skills?(?:\s*&\s*tools?)?\s*:?\s*$/i.test(line)) {
      inSkillsSection = true;
      continue;
    }

    if (inSkillsSection) {
      if (/^(experience|education|projects|certifications|summary|work history)\b/i.test(line)) {
        break;
      }
      sectionLines.push(line);
    }

    if (/^(technical\s+)?skills?(?:\s*&\s*tools?)?\s*:/i.test(line)) {
      const inline = line.replace(/^(technical\s+)?skills?(?:\s*&\s*tools?)?\s*:\s*/i, "");
      if (inline) sectionLines.push(inline);
      inSkillsSection = true;
      continue;
    }

    if (inSkillsSection && line.includes("|") && line.split("|").length >= 2) {
      sectionLines.push(line);
    }
  }

  return sectionLines;
}

function splitSkillLine(line: string): string[] {
  return line
    .split(/\||,|;|\u2022|·|\t/)
    .map((part) => part.replace(/^[\s\-–—]+|[\s\-–—]+$/g, "").trim())
    .filter(Boolean);
}

export function resumeHasSkill(resumeSkills: string[], requiredSkill: string): boolean {
  const requiredCanonical = normalizeSkillName(requiredSkill) ?? requiredSkill;
  const requiredLower = requiredCanonical.toLowerCase();

  return resumeSkills.some((skill) => {
    const canonical = normalizeSkillName(skill) ?? skill;
    return canonical.toLowerCase() === requiredLower;
  });
}

export function extractExperienceLines(text: string): string[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 10);

  const experienceKeywords =
    /engineer|developer|manager|analyst|architect|lead|director|intern|consultant/i;

  return lines.filter((l) => experienceKeywords.test(l)).slice(0, 10);
}

export function extractEducationLines(text: string): string[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 5);

  const educationKeywords =
    /university|college|bachelor|master|phd|b\.s\.|m\.s\.|b\.a\.|m\.a\.|degree|school/i;

  return lines.filter((l) => educationKeywords.test(l)).slice(0, 5);
}
