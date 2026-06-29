import companiesJson from "@/config/companies.json";
import {
  getRuntimeCompanies,
  loadCompanyRegistry,
  ProviderRegistry,
  resolveProviderId,
} from "@/registry";
import type { CompanyConfig } from "@/types/company";
import type { Job } from "@/types/job";
import type { FetchResult, ProviderId } from "@/types/provider";
import { computeStats } from "@/utils/normalize";
import type { JobsResponse } from "@/types/job";
import type { ParsedResume } from "@/types/resume";
import { scoreJobsWithKeywordMatcher } from "@/matcher/keyword";
import { scoreJobsWithEmbeddingMatcher } from "@/matcher/embedding";
import { enrichJobsWithRequiredSkills } from "@/utils/jobSkills";
import { deduplicateJobs } from "@/utils/deduplicate";
import { sleep } from "@/utils/retry";

const RATE_LIMITED_PROVIDERS = new Set<ProviderId>(["linkedin"]);
const RATE_LIMIT_GAP_MS = 2500;

const companyRegistry = loadCompanyRegistry(
  companiesJson as (CompanyConfig & { ats?: ProviderId })[]
);

async function fetchCompanyJobs(
  company: CompanyConfig
): Promise<FetchResult> {
  const providerId = resolveProviderId(company);
  const jobs = await ProviderRegistry.fetch(company);

  return {
    company: company.company,
    provider: providerId,
    jobs: jobs.map((job) => ({
      ...job,
      boardCompany: job.boardCompany ?? company.company,
    })),
  };
}

function settleResult(
  company: CompanyConfig,
  result: PromiseSettledResult<FetchResult>
): FetchResult {
  if (result.status === "fulfilled") return result.value;

  return {
    company: company.company,
    provider: resolveProviderId(company),
    jobs: [],
    error:
      result.reason instanceof Error
        ? result.reason.message
        : "Unknown fetch error",
  };
}

/**
 * Job Aggregator — heart of the application.
 *
 * Load companies → group by provider → fetch → merge → dedupe → enrich → score
 */
export async function aggregateJobs(
  companyList: CompanyConfig[] = companyRegistry
): Promise<FetchResult[]> {
  const enabled = getRuntimeCompanies(companyList);
  const enabledKeys = new Set(
    enabled.map((c) => `${c.company}::${resolveProviderId(c)}`)
  );
  const skipped = companyList.filter((c) => {
    if (c.enabled === false) return false;
    try {
      const key = `${c.company}::${resolveProviderId(c)}`;
      return !enabledKeys.has(key);
    } catch {
      return true;
    }
  });

  const rateLimited = enabled.filter((c) =>
    RATE_LIMITED_PROVIDERS.has(resolveProviderId(c))
  );
  const parallel = enabled.filter(
    (c) => !RATE_LIMITED_PROVIDERS.has(resolveProviderId(c))
  );

  const parallelResults = await Promise.allSettled(
    parallel.map((company) => fetchCompanyJobs(company))
  );

  const sequentialResults: PromiseSettledResult<FetchResult>[] = [];
  for (const company of rateLimited) {
    sequentialResults.push(
      await Promise.allSettled([fetchCompanyJobs(company)]).then((r) => r[0]!)
    );
    if (company !== rateLimited[rateLimited.length - 1]) {
      await sleep(RATE_LIMIT_GAP_MS);
    }
  }

  const orderedCompanies = [...parallel, ...rateLimited];
  const allResults = [...parallelResults, ...sequentialResults];

  return allResults.map((result, index) =>
    settleResult(orderedCompanies[index], result)
  ).concat(
    skipped.map((c) => ({
      company: c.company,
      provider: resolveProviderId(c),
      jobs: [],
      error: "Skipped: not verified — run `npm run discover` to onboard",
    }))
  );
}

export async function fetchAllJobs(
  options: {
    companies?: CompanyConfig[];
    resume?: ParsedResume | null;
    matcher?: "keyword" | "embedding";
  } = {}
): Promise<
  JobsResponse & { fetchErrors: string[]; sourceCounts: Record<string, number> }
> {
  const fetchResults = await aggregateJobs(options.companies);

  let jobs: Job[] = deduplicateJobs(
    enrichJobsWithRequiredSkills(fetchResults.flatMap((r) => r.jobs))
  );

  if (options.resume) {
    jobs =
      options.matcher === "embedding"
        ? await scoreJobsWithEmbeddingMatcher(jobs, options.resume)
        : scoreJobsWithKeywordMatcher(jobs, options.resume);
  }

  const sourceCounts: Record<string, number> = {};
  for (const job of jobs) {
    sourceCounts[job.source] = (sourceCounts[job.source] ?? 0) + 1;
  }

  return {
    jobs,
    stats: computeStats(jobs),
    fetchedAt: new Date().toISOString(),
    fetchErrors: getFetchErrors(fetchResults),
    sourceCounts,
  };
}

export function getFetchErrors(results: FetchResult[]): string[] {
  return results
    .filter((r) => r.error)
    .map((r) => `${r.company}: ${r.error}`);
}

export function getCompanyRegistry(): CompanyConfig[] {
  return companyRegistry;
}
