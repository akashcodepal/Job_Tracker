import axios from "axios";
import type { CompanyConfig } from "@/types/company";
import type { DiscoverInput, DiscoverResult, VerifyResult } from "@/types/discovery";
import {
  extractAshbyBoard,
  slugifyCompany,
  slugifyKebab,
} from "../detectAts";

function careerUrl(board: string): string {
  return `https://jobs.ashbyhq.com/${board}`;
}

function apiUrl(board: string): string {
  return `https://api.ashbyhq.com/posting-api/job-board/${board}`;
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
  verified: boolean
): CompanyConfig {
  return {
    company,
    provider: "ashby",
    board,
    careerUrl: careerUrl(board),
    apiUrl: apiUrl(board),
    verified,
    verifiedAt: verified ? new Date().toISOString() : undefined,
    enabled: verified,
  };
}

export async function discoverAshby(
  input: DiscoverInput
): Promise<DiscoverResult> {
  const candidates = new Set<string>();
  if (input.slug) candidates.add(input.slug);
  candidates.add(slugifyKebab(input.company));
  candidates.add(slugifyCompany(input.company));

  if (input.careerUrl) {
    const board = extractAshbyBoard(input.careerUrl);
    if (board) candidates.add(board);
  }

  for (const board of candidates) {
    if (!board) continue;
    const probe = await probeBoard(board);
    if (probe.ok) {
      const verified = probe.jobCount > 0;
      return {
        company: input.company,
        provider: "ashby",
        status: verified ? "verified" : "needs_manual_review",
        careerUrl: careerUrl(board),
        apiUrl: apiUrl(board),
        board,
        jobCount: probe.jobCount,
        verified,
        verifiedAt: verified ? new Date().toISOString() : null,
        config: buildConfig(input.company, board, verified),
        notes: [],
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
    notes: [],
    error: "No Ashby board found for this company",
  };
}

export async function verifyAshby(
  company: CompanyConfig
): Promise<VerifyResult> {
  const board = company.board ?? extractAshbyBoard(company.careerUrl ?? "") ?? "";
  const probe = await probeBoard(board);
  const verified = probe.ok && probe.jobCount > 0;

  return {
    company: company.company,
    provider: "ashby",
    status: verified ? "verified" : probe.ok ? "needs_manual_review" : "failed",
    reachable: probe.ok,
    jobCount: probe.jobCount,
    verified,
    verifiedAt: new Date().toISOString(),
    error: probe.ok ? undefined : `Ashby board "${board}" unreachable`,
  };
}
