import { chromium, type Page } from "playwright";
import type { CompanyConfig } from "@/types/company";
import type { Job } from "@/types/job";
import {
  createJobId,
  inferCountry,
  inferExperienceLevel,
  inferRemote,
} from "@/utils/normalize";

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  "Accept-Language": "en-US,en;q=0.9",
};

interface ScrapedListing {
  title: string;
  company: string;
  location: string;
  url: string;
  description?: string;
}

async function scrapeWithSelectors(
  page: Page,
  selectors: string[]
): Promise<ScrapedListing[]> {
  return page.evaluate((sels) => {
    const results: ScrapedListing[] = [];
    const seen = new Set<string>();

    for (const selector of sels) {
      document.querySelectorAll(selector).forEach((el) => {
        const link = el.querySelector("a[href]") as HTMLAnchorElement | null;
        const href = link?.href ?? (el as HTMLAnchorElement).href ?? "";
        const title =
          el.querySelector("h2, h3, .title, [class*='title']")?.textContent?.trim() ||
          link?.textContent?.trim() ||
          "";
        const company =
          el.querySelector(".company, [class*='company'], .subTitle, [class*='employer']")
            ?.textContent?.trim() || "Unknown";
        const location =
          el.querySelector(".location, [class*='location'], [class*='loc']")
            ?.textContent?.trim() || "India";

        if (!title || !href || seen.has(href)) return;
        seen.add(href);
        results.push({ title, company, location, url: href });
      });
    }

    return results;
  }, selectors);
}

async function fetchWithPlaywright(
  url: string,
  selectors: string[],
  maxJobs = 30
): Promise<ScrapedListing[]> {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ extraHTTPHeaders: BROWSER_HEADERS });
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForTimeout(6000);
    const listings = await scrapeWithSelectors(page, selectors);
    return listings.slice(0, maxJobs);
  } finally {
    await browser.close();
  }
}

function listingsToJobs(
  listings: ScrapedListing[],
  source: Job["source"],
  boardCompany: string
): Job[] {
  return listings.map((item) => ({
    id: createJobId(item.company, item.title, `${source}-${item.url}`),
    company: item.company,
    boardCompany,
    title: item.title,
    location: item.location,
    description: item.description ?? "",
    applyUrl: item.url,
    source,
    postedAt: null,
    remote: inferRemote(item.location),
    country: inferCountry(item.location) ?? "India",
    experienceLevel: inferExperienceLevel(item.title),
    atsScore: null,
  }));
}

export async function fetchNaukriJobs(
  company: CompanyConfig
): Promise<Job[]> {
  const keyword = (company.keywords ?? company.board ?? "developer").replace(
    /\s+/g,
    "-"
  );
  const url = `https://www.naukri.com/${keyword}-jobs-in-india`;

  const listings = await fetchWithPlaywright(url, [
    ".srp-jobtuple-wrapper",
    ".jobTuple",
    "article.jobTuple",
    "[class*='jobTuple']",
    ".list-item",
  ]);

  return listingsToJobs(listings, "naukri", company.company);
}

export async function fetchHiristJobs(
  company: CompanyConfig
): Promise<Job[]> {
  const query = encodeURIComponent(company.keywords ?? company.board ?? "react");
  const loc = encodeURIComponent(company.location ?? "bangalore");
  const url = `https://www.hirist.tech/job-search?query=${query}&loc=${loc}`;

  const listings = await fetchWithPlaywright(url, [
    "a[href*='/job/']",
    "[class*='job-card']",
    "[class*='JobCard']",
    ".joblist li",
  ]);

  return listingsToJobs(listings, "hirist", company.company);
}

export async function fetchCutshortJobs(
  company: CompanyConfig
): Promise<Job[]> {
  const slug = (company.board ?? "react-jobs-in-india").replace(/\s+/g, "-");
  const url = `https://cutshort.io/jobs/${slug}`;

  const listings = await fetchWithPlaywright(url, [
    "a[href*='/job/']",
    "[class*='JobCard']",
    "[data-testid*='job']",
    ".job-card",
  ]);

  return listingsToJobs(listings, "cutshort", company.company);
}
