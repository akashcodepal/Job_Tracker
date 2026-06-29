import axios from "axios";
import type { CompanyConfig } from "@/types/company";
import type { DiscoverInput, DiscoverResult, VerifyResult } from "@/types/discovery";
import {
  detectProviderFromUrl,
  extractGreenhouseBoard,
  slugifyCompany,
  slugifyKebab,
} from "../detectAts";

const GH_API = "https://boards-api.greenhouse.io/v1/boards";

function careerUrl(board: string): string {
  return `https://boards.greenhouse.io/${board}`;
}

function apiUrl(board: string): string {
  return `${GH_API}/${board}/jobs?content=true`;
}

async function probeBoard(
  board: string
): Promise<{ ok: boolean; jobCount: number }> {
  try {
    const { data, status } = await axios.get<{ jobs: unknown[] }>(
      apiUrl(board),
      { timeout: 12000, validateStatus: (s) => s < 500 }
    );
    if (status !== 200 || !Array.isArray(data.jobs)) {
      return { ok: false, jobCount: 0 };
    }
    return { ok: true, jobCount: data.jobs.length };
  } catch {
    return { ok: false, jobCount: 0 };
  }
}

function buildConfig(
  company: string,
  board: string,
  jobCount: number,
  verified: boolean
): CompanyConfig {
  const now = new Date().toISOString();
  return {
    company,
    provider: "greenhouse",
    board,
    careerUrl: careerUrl(board),
    apiUrl: apiUrl(board),
    verified,
    verifiedAt: verified ? now : undefined,
    enabled: verified,
  };
}

export async function discoverGreenhouse(
  input: DiscoverInput
): Promise<DiscoverResult> {
  const notes: string[] = [];
  const candidates = new Set<string>();

  if (input.slug) candidates.add(input.slug);
  candidates.add(slugifyKebab(input.company));
  candidates.add(slugifyCompany(input.company));

  if (input.careerUrl) {
    const board = extractGreenhouseBoard(input.careerUrl);
    if (board) candidates.add(board);
    else notes.push("Career URL is not a Greenhouse board URL");
  }

  for (const board of candidates) {
    if (!board) continue;
    const probe = await probeBoard(board);
    if (probe.ok) {
      const verified = probe.jobCount > 0;
      return {
        company: input.company,
        provider: "greenhouse",
        status: verified ? "verified" : "needs_manual_review",
        careerUrl: careerUrl(board),
        apiUrl: apiUrl(board),
        board,
        jobCount: probe.jobCount,
        verified,
        verifiedAt: verified ? new Date().toISOString() : null,
        config: buildConfig(input.company, board, probe.jobCount, verified),
        notes,
      };
    }
  }

  return {
    company: input.company,
    provider: null,
    status: "failed",
    careerUrl: null,
    apiUrl: null,
    board: null,
    jobCount: 0,
    verified: false,
    verifiedAt: null,
    config: null,
    notes,
    error: "No Greenhouse board found for this company",
  };
}

export async function verifyGreenhouse(
  company: CompanyConfig
): Promise<VerifyResult> {
  const board =
    company.board ?? extractGreenhouseBoard(company.careerUrl ?? "") ?? "";
  const probe = await probeBoard(board);
  const verified = probe.ok && probe.jobCount > 0;

  return {
    company: company.company,
    provider: "greenhouse",
    status: verified ? "verified" : probe.ok ? "needs_manual_review" : "failed",
    reachable: probe.ok,
    jobCount: probe.jobCount,
    verified,
    verifiedAt: new Date().toISOString(),
    error: probe.ok ? undefined : `Greenhouse board "${board}" unreachable`,
  };
}

export function discoverFromCareerUrl(
  company: string,
  careerUrl: string
): Promise<DiscoverResult> | null {
  if (detectProviderFromUrl(careerUrl) !== "greenhouse") return null;
  const board = extractGreenhouseBoard(careerUrl);
  if (!board) return null;
  return discoverGreenhouse({ company, careerUrl, slug: board });
}
