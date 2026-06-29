import { chromium } from "playwright";
import { resolveCareerUrl } from "@/registry/companyConfig";
import type { CompanyConfig } from "@/types/company";
import type { Job } from "@/types/job";
import {
  createJobId,
  inferCountry,
  inferExperienceLevel,
  inferRemote,
  isIndiaLocation,
} from "@/utils/normalize";

interface WorkdayListing {
  title: string;
  location: string;
  url: string;
}

const MAX_JOBS = 50;
const DESCRIPTION_CONCURRENCY = 4;

function buildWorkdayUrl(company: CompanyConfig): string {
  const base = resolveCareerUrl(company);

  if (!company.keywords?.trim()) return base;

  const url = new URL(base);
  url.searchParams.set("q", company.keywords.trim());
  return url.toString();
}

function cleanWorkdayLocation(raw: string): string {
  return raw
    .replace(/^locations?\s*/i, "")
    .replace(/^\d+\s+locations?$/i, "Multiple locations")
    .trim();
}

function matchesLocationFilter(
  location: string,
  country: string | null,
  filter: string
): boolean {
  const haystack = `${location} ${country ?? ""}`.toLowerCase();
  const needle = filter.toLowerCase();

  if (needle === "india") {
    return isIndiaLocation(location, country);
  }

  return haystack.includes(needle);
}

/**
 * Workday career sites vary heavily. This fetcher uses Playwright to scrape
 * the public job listing page when a full Workday URL is provided as `board`.
 * Use `keywords` to search (e.g. "Computer Scientist") and `locationFilter`
 * to keep only jobs in a region (e.g. "India" or "Noida").
 */
export async function fetchWorkdayJobs(
  company: CompanyConfig
): Promise<Job[]> {
  const boardUrl = buildWorkdayUrl(company);

  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage();
    await page.goto(boardUrl, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });

    await page
      .waitForSelector('a[data-automation-id="jobTitle"]', { timeout: 15000 })
      .catch(() => undefined);

    await page.waitForTimeout(2000);

    for (let i = 0; i < 5; i++) {
      const loadMore = page.locator(
        'button[data-automation-id="loadMoreJobs"], button:has-text("Load More")'
      );
      if ((await loadMore.count()) === 0) break;
      await loadMore.first().click().catch(() => undefined);
      await page.waitForTimeout(1500);
    }

    const rawJobs = await page.evaluate(() => {
      const results: WorkdayListing[] = [];
      const seen = new Set<string>();

      const links = document.querySelectorAll('a[data-automation-id="jobTitle"]');
      links.forEach((link) => {
        const title = link.textContent?.trim() ?? "";
        const url = (link as HTMLAnchorElement).href ?? "";
        const card = link.closest("li, div[data-automation-id]");
        const locationEl = card?.querySelector(
          '[data-automation-id="locations"], [data-automation-id="location"]'
        );
        const location = locationEl?.textContent?.trim() ?? "Unknown";
        const key = `${title}::${url}`;
        if (title && url && !seen.has(key)) {
          seen.add(key);
          results.push({ title, location, url });
        }
      });

      return results;
    });

    let listings = rawJobs.map((item) => ({
      ...item,
      location: cleanWorkdayLocation(item.location),
    }));

    if (company.locationFilter) {
      listings = listings.filter((item) => {
        const country = inferCountry(item.location);
        return matchesLocationFilter(
          item.location,
          country,
          company.locationFilter!
        );
      });
    }

    listings = listings.slice(0, MAX_JOBS);
    const descriptions = await fetchDescriptions(browser, listings);

    return listings.map((item, index) => ({
      id: createJobId(company.company, item.title, "workday"),
      company: company.company,
      title: item.title,
      location: item.location,
      description: descriptions[index] ?? "",
      applyUrl: item.url,
      source: "workday" as const,
      postedAt: null,
      remote: inferRemote(item.location),
      country: inferCountry(item.location),
      experienceLevel: inferExperienceLevel(
        `${item.title} ${descriptions[index] ?? ""}`
      ),
      atsScore: null,
    }));
  } finally {
    await browser.close();
  }
}

async function fetchDescriptions(
  browser: Awaited<ReturnType<typeof chromium.launch>>,
  listings: WorkdayListing[]
): Promise<string[]> {
  const descriptions = new Array<string>(listings.length).fill("");

  for (let i = 0; i < listings.length; i += DESCRIPTION_CONCURRENCY) {
    const batch = listings.slice(i, i + DESCRIPTION_CONCURRENCY);
    const batchResults = await Promise.all(
      batch.map((listing) => fetchWorkdayDescription(browser, listing.url))
    );
    batchResults.forEach((description, offset) => {
      descriptions[i + offset] = description;
    });
  }

  return descriptions;
}

async function fetchWorkdayDescription(
  browser: Awaited<ReturnType<typeof chromium.launch>>,
  url: string
): Promise<string> {
  const page = await browser.newPage();
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
    await page
      .waitForSelector('[data-automation-id="jobPostingDescription"]', {
        timeout: 10000,
      })
      .catch(() => undefined);

    const description = await page.evaluate(() => {
      const el = document.querySelector(
        '[data-automation-id="jobPostingDescription"]'
      );
      return el?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    });

    return description;
  } catch {
    return "";
  } finally {
    await page.close();
  }
}
