import type { CompanyConfig } from "@/types/company";
import type { ProviderId } from "@/types/provider";

export function resolveProviderId(config: CompanyConfig): ProviderId {
  const id = config.provider ?? config.ats;
  if (!id) {
    throw new Error(
      `Company "${config.company}" is missing "provider" in companies.json`
    );
  }
  return id;
}

export function resolveCareerUrl(config: CompanyConfig): string {
  if (config.careerUrl) return config.careerUrl;
  if (config.url?.startsWith("http")) return config.url;
  if (config.board?.startsWith("http")) return config.board;

  const provider = resolveProviderId(config);
  const board = config.board ?? "";

  switch (provider) {
    case "greenhouse":
      return `https://boards.greenhouse.io/${board}`;
    case "lever":
      return `https://jobs.lever.co/${board}`;
    case "ashby":
      return `https://jobs.ashbyhq.com/${board}`;
    case "workday":
      return board.startsWith("http")
        ? board
        : `https://${board}.wd5.myworkdayjobs.com/en-US/Careers`;
    default:
      return board;
  }
}

/** Runtime fetch endpoint — prefers verified `apiUrl`. */
export function resolveApiUrl(config: CompanyConfig): string {
  if (config.apiUrl) return config.apiUrl;

  const provider = resolveProviderId(config);
  const board = config.board ?? "";

  switch (provider) {
    case "greenhouse":
      return `https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`;
    case "lever":
      return `https://api.lever.co/v0/postings/${board}?mode=json`;
    case "ashby":
      return `https://api.ashbyhq.com/posting-api/job-board/${board}`;
    case "workday":
      return resolveCareerUrl(config);
    default:
      return resolveCareerUrl(config);
  }
}

/** @deprecated Use resolveCareerUrl or resolveApiUrl */
export function resolveBoardOrUrl(config: CompanyConfig): string {
  return config.url ?? config.board ?? resolveCareerUrl(config);
}

export function normalizeCompanyConfig(
  raw: CompanyConfig & { ats?: ProviderId }
): CompanyConfig {
  const provider = raw.provider ?? raw.ats;
  const board =
    raw.board ??
    (raw.careerUrl?.includes("greenhouse.io/")
      ? raw.careerUrl.split("/").pop()
      : undefined) ??
    raw.url ??
    "";

  const careerUrl =
    raw.careerUrl ??
    (raw.board?.startsWith("http") ? raw.board : undefined) ??
    (raw.url?.startsWith("http") ? raw.url : undefined);

  const apiUrl =
    raw.apiUrl ??
    (provider && board && !board.startsWith("http")
      ? buildDefaultApiUrl(provider, board)
      : careerUrl);

  return {
    ...raw,
    provider,
    board: board.startsWith("http") ? board : board || undefined,
    careerUrl,
    apiUrl,
    url: raw.url ?? careerUrl,
    verified: raw.verified ?? inferLegacyVerified(raw),
  };
}

function buildDefaultApiUrl(provider: ProviderId, board: string): string | undefined {
  switch (provider) {
    case "greenhouse":
      return `https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`;
    case "lever":
      return `https://api.lever.co/v0/postings/${board}?mode=json`;
    case "ashby":
      return `https://api.ashbyhq.com/posting-api/job-board/${board}`;
    default:
      return undefined;
  }
}

/** Legacy entries without `verified` field — treat as verified if board exists */
function inferLegacyVerified(raw: CompanyConfig): boolean {
  if (raw.verified !== undefined) return raw.verified;
  const provider = raw.provider ?? raw.ats;
  if (!provider) return false;
  if (["linkedin", "naukri", "hirist", "cutshort"].includes(provider)) {
    return Boolean(raw.keywords || raw.board);
  }
  return Boolean(raw.board || raw.apiUrl || raw.careerUrl || raw.url);
}

export function loadCompanyRegistry(
  entries: (CompanyConfig & { ats?: ProviderId })[]
): CompanyConfig[] {
  return entries.map(normalizeCompanyConfig);
}

export function getEnabledCompanies(entries: CompanyConfig[]): CompanyConfig[] {
  return entries.filter((c) => c.enabled !== false);
}

/** Runtime: enabled companies ready to fetch */
export function getRuntimeCompanies(entries: CompanyConfig[]): CompanyConfig[] {
  return getEnabledCompanies(entries).filter((c) => {
    if (c.verified === false) return false;
    const provider = c.provider ?? c.ats;
    if (!provider) return false;
    if (["linkedin", "naukri", "hirist", "cutshort"].includes(provider)) {
      return Boolean(c.keywords || c.board);
    }
    return Boolean(c.apiUrl || c.board || c.careerUrl);
  });
}

export function toRegistryEntry(
  result: import("@/types/discovery").DiscoverResult
): CompanyConfig | null {
  if (!result.config) return null;
  return result.config;
}
