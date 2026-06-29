import type { ProviderId } from "@/types/provider";

const HOST_PATTERNS: { pattern: RegExp; provider: ProviderId }[] = [
  { pattern: /myworkdayjobs\.com/i, provider: "workday" },
  { pattern: /greenhouse\.io/i, provider: "greenhouse" },
  { pattern: /lever\.co/i, provider: "lever" },
  { pattern: /ashbyhq\.com/i, provider: "ashby" },
  { pattern: /smartrecruiters\.com/i, provider: "smartrecruiters" },
  { pattern: /linkedin\.com/i, provider: "linkedin" },
];

export function detectProviderFromUrl(url: string): ProviderId | null {
  for (const { pattern, provider } of HOST_PATTERNS) {
    if (pattern.test(url)) return provider;
  }
  return null;
}

export function extractGreenhouseBoard(url: string): string | null {
  const match = url.match(/greenhouse\.io\/([^/?#]+)/i);
  return match?.[1] ?? null;
}

export function extractLeverBoard(url: string): string | null {
  const match = url.match(/lever\.co\/([^/?#]+)/i);
  return match?.[1] ?? null;
}

export function extractAshbyBoard(url: string): string | null {
  const match = url.match(/ashbyhq\.com\/([^/?#]+)/i);
  return match?.[1] ?? null;
}

export function slugifyCompany(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .replace(/^-|-$/g, "");
}

export function slugifyKebab(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
