import axios from "axios";
import { chromium } from "playwright";
import type { CompanyConfig } from "@/types/company";
import type { DiscoverInput, DiscoverResult, VerifyResult } from "@/types/discovery";
import { slugifyKebab } from "../detectAts";

const WD_HOSTS = ["wd1", "wd3", "wd5"] as const;
const WD_PATHS = ["en-US/Careers", "external_experienced", "en-US/external_experienced"];

async function probeCareerPage(
  url: string
): Promise<{ ok: boolean; jobCount: number }> {
  if (!url.includes("myworkdayjobs.com")) {
    return { ok: false, jobCount: 0 };
  }

  try {
    const { status } = await axios.get(url, {
      timeout: 15000,
      validateStatus: (s) => s < 500,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
      },
    });
    if (status >= 400) return { ok: false, jobCount: 0 };
  } catch {
    return { ok: false, jobCount: 0 };
  }

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page
      .waitForSelector('a[data-automation-id="jobTitle"]', { timeout: 12000 })
      .catch(() => undefined);
    const jobCount = await page
      .locator('a[data-automation-id="jobTitle"]')
      .count();
    return { ok: jobCount > 0, jobCount };
  } catch {
    return { ok: false, jobCount: 0 };
  } finally {
    await browser.close();
  }
}

function buildConfig(company: string, careerUrl: string, verified: boolean): CompanyConfig {
  return {
    company,
    provider: "workday",
    careerUrl,
    apiUrl: careerUrl,
    board: careerUrl,
    verified,
    verifiedAt: verified ? new Date().toISOString() : undefined,
    enabled: verified,
  };
}

function careerCandidates(company: string, slug?: string): string[] {
  const base = slug ?? slugifyKebab(company);
  const compact = base.replace(/-/g, "");
  const names = [...new Set([base, compact])];
  const urls: string[] = [];

  for (const name of names) {
    for (const host of WD_HOSTS) {
      for (const path of WD_PATHS) {
        urls.push(`https://${name}.${host}.myworkdayjobs.com/${path}`);
      }
    }
  }

  return urls;
}

export async function discoverWorkday(
  input: DiscoverInput
): Promise<DiscoverResult> {
  const notes: string[] = [];
  const candidates = input.careerUrl
    ? [input.careerUrl]
    : careerCandidates(input.company, input.slug);

  for (const url of candidates) {
    notes.push(`Trying ${url}`);
    const probe = await probeCareerPage(url);
    if (probe.ok) {
      const verified = probe.jobCount > 0;
      return {
        company: input.company,
        provider: "workday",
        status: verified ? "verified" : "needs_manual_review",
        careerUrl: url,
        apiUrl: url,
        board: url,
        jobCount: probe.jobCount,
        verified,
        verifiedAt: verified ? new Date().toISOString() : null,
        config: buildConfig(input.company, url, verified),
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
    error:
      "No Workday careers page found. Pass --url with the exact careers URL from the company site.",
  };
}

export async function verifyWorkday(
  company: CompanyConfig
): Promise<VerifyResult> {
  const url = company.careerUrl ?? company.apiUrl ?? company.board ?? "";
  const probe = await probeCareerPage(url);
  const verified = probe.ok && probe.jobCount > 0;

  return {
    company: company.company,
    provider: "workday",
    status: verified ? "verified" : probe.ok ? "needs_manual_review" : "failed",
    reachable: probe.ok,
    jobCount: probe.jobCount,
    verified,
    verifiedAt: new Date().toISOString(),
    error: probe.ok ? undefined : `Workday URL unreachable: ${url}`,
  };
}
