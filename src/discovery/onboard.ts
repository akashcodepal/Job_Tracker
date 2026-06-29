import type { CompanyConfig } from "@/types/company";
import type { DiscoverInput, DiscoverResult, VerifyResult } from "@/types/discovery";
import type { ProviderId } from "@/types/provider";
import { detectProviderFromUrl } from "./detectAts";
import { discoverAshby, verifyAshby } from "./providers/ashby";
import { discoverGreenhouse, verifyGreenhouse } from "./providers/greenhouse";
import { discoverLever, verifyLever } from "./providers/lever";
import { discoverWorkday, verifyWorkday } from "./providers/workday";

const DISCOVER_ORDER: ProviderId[] = [
  "greenhouse",
  "lever",
  "ashby",
  "workday",
];

/**
 * Onboarding System — discovers how to fetch jobs for a company.
 * Run via CLI (`npm run discover`), not at refresh time.
 */
export async function onboardCompany(
  input: DiscoverInput
): Promise<DiscoverResult> {
  if (input.careerUrl) {
    const provider = detectProviderFromUrl(input.careerUrl);
    if (provider) {
      const result = await discoverWithProvider(provider, input);
      if (result.status !== "failed") return result;
    }
  }

  const notes: string[] = [];
  for (const provider of DISCOVER_ORDER) {
    const result = await discoverWithProvider(provider, input);
    notes.push(...result.notes);
    if (result.status === "verified" || result.status === "needs_manual_review") {
      return { ...result, notes };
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
    error:
      "Could not detect ATS. Try --url with the careers page URL or --slug with the board name.",
  };
}

async function discoverWithProvider(
  provider: ProviderId,
  input: DiscoverInput
): Promise<DiscoverResult> {
  switch (provider) {
    case "greenhouse":
      return discoverGreenhouse(input);
    case "lever":
      return discoverLever(input);
    case "ashby":
      return discoverAshby(input);
    case "workday":
      return discoverWorkday(input);
    default:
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
        error: `Provider "${provider}" does not support auto-discovery`,
      };
  }
}

export async function verifyCompanyConfig(
  company: CompanyConfig
): Promise<VerifyResult> {
  const provider = company.provider ?? company.ats;
  if (!provider) {
    return {
      company: company.company,
      provider: "greenhouse",
      status: "failed",
      reachable: false,
      jobCount: 0,
      verified: false,
      verifiedAt: new Date().toISOString(),
      error: "Missing provider",
    };
  }

  switch (provider) {
    case "greenhouse":
      return verifyGreenhouse(company);
    case "lever":
      return verifyLever(company);
    case "ashby":
      return verifyAshby(company);
    case "workday":
      return verifyWorkday(company);
    case "linkedin":
    case "naukri":
    case "hirist":
    case "cutshort":
    case "smartrecruiters":
      return {
        company: company.company,
        provider,
        status: company.keywords || company.board ? "verified" : "failed",
        reachable: Boolean(company.keywords || company.board),
        jobCount: 0,
        verified: Boolean(company.keywords || company.board),
        verifiedAt: new Date().toISOString(),
        error: company.keywords ? undefined : "LinkedIn-style entries need keywords",
      };
    default:
      return {
        company: company.company,
        provider,
        status: "failed",
        reachable: false,
        jobCount: 0,
        verified: false,
        verifiedAt: new Date().toISOString(),
        error: `No verifier for provider "${provider}"`,
      };
  }
}
