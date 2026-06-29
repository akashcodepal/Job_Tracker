import axios from "axios";
import * as cheerio from "cheerio";
import type { CompanyConfig } from "@/types/company";
import type { Job } from "@/types/job";
import {
  createJobId,
  inferCountry,
  inferExperienceLevel,
  inferRemote,
} from "@/utils/normalize";
import { retryWithBackoff, sleep } from "@/utils/retry";

interface LinkedInListing {
  jobId: string;
  title: string;
  company: string;
  location: string;
  postedAt: string | null;
  applyUrl: string;
}

const LINKEDIN_HEADERS = {
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "en-US,en;q=0.9",
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
};

const MAX_LISTINGS = 25;
const DESCRIPTION_CONCURRENCY = 3;
const REQUEST_GAP_MS = 400;

/** LinkedIn uses both /jobs/view/123456 and /jobs/view/slug-at-company-123456 */
function extractLinkedInJobId(href: string): string | null {
  const trailingMatch = href.match(/(\d{8,})(?:\?|&|$)/);
  if (trailingMatch) return trailingMatch[1];

  const legacyMatch = href.match(/jobs\/view\/(\d+)/);
  return legacyMatch?.[1] ?? null;
}

async function linkedInGet(url: string): Promise<string> {
  const { data } = await retryWithBackoff(
    () =>
      axios.get<string>(url, {
        timeout: 20000,
        headers: LINKEDIN_HEADERS,
      }),
    { maxAttempts: 3, baseDelayMs: 3000 }
  );
  return data;
}

async function fetchLinkedInDescription(jobId: string): Promise<string> {
  try {
    const url = `https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/${jobId}`;
    const data = await linkedInGet(url);

    const $ = cheerio.load(data);
    const description =
      $(".show-more-less-html__markup").text().trim() ||
      $(".description__text").text().trim() ||
      $("article").text().trim();

    return description.replace(/\s+/g, " ").trim();
  } catch {
    return "";
  }
}

async function fetchDescriptionsParallel(
  jobIds: string[]
): Promise<Map<string, string>> {
  const results = new Map<string, string>();

  for (let i = 0; i < jobIds.length; i += DESCRIPTION_CONCURRENCY) {
    const batch = jobIds.slice(i, i + DESCRIPTION_CONCURRENCY);
    const descriptions = await Promise.all(
      batch.map((jobId) => fetchLinkedInDescription(jobId))
    );
    batch.forEach((jobId, index) => {
      results.set(jobId, descriptions[index] ?? "");
    });
    if (i + DESCRIPTION_CONCURRENCY < jobIds.length) {
      await sleep(REQUEST_GAP_MS);
    }
  }

  return results;
}

function parseLinkedInSearchHtml(html: string): LinkedInListing[] {
  const $ = cheerio.load(html);
  const listings: LinkedInListing[] = [];

  $("li").each((_, element) => {
    const card = $(element);
    const titleLink = card
      .find("a.base-card__full-link, a[href*='/jobs/view/']")
      .first();
    const href = titleLink.attr("href") ?? "";
    const jobId = extractLinkedInJobId(href);
    const title =
      card.find(".base-search-card__title").text().trim() ||
      titleLink.text().trim();
    const company = card.find(".base-search-card__subtitle").text().trim();
    const location = card.find(".job-search-card__location").text().trim();
    const datetime = card.find("time").attr("datetime") ?? null;

    if (!jobId || !title) return;

    listings.push({
      jobId,
      title,
      company: company || "LinkedIn",
      location: location || "Unknown",
      postedAt: datetime,
      applyUrl: `https://www.linkedin.com/jobs/view/${jobId}`,
    });
  });

  return listings;
}

export async function fetchLinkedInJobs(
  company: CompanyConfig
): Promise<Job[]> {
  const keywords = company.keywords ?? company.board ?? company.company;
  const location = company.location ?? "India";
  const listings: LinkedInListing[] = [];

  for (let start = 0; start < MAX_LISTINGS; start += 25) {
    const url =
      "https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?" +
      new URLSearchParams({
        keywords,
        location,
        start: String(start),
      }).toString();

    const data = await linkedInGet(url);
    const batch = parseLinkedInSearchHtml(data);
    if (batch.length === 0) break;
    listings.push(...batch);
    if (listings.length >= MAX_LISTINGS) break;
    await sleep(REQUEST_GAP_MS);
  }

  const unique = new Map<string, LinkedInListing>();
  for (const listing of listings.slice(0, MAX_LISTINGS)) {
    unique.set(listing.jobId, listing);
  }

  const filtered = Array.from(unique.values()).filter((listing) => {
    if (!company.employerFilter) return true;
    return listing.company
      .toLowerCase()
      .includes(company.employerFilter.toLowerCase());
  });

  const descriptions = await fetchDescriptionsParallel(
    filtered.map((listing) => listing.jobId)
  );

  return filtered.map((listing) => {
    const description = descriptions.get(listing.jobId) ?? "";

    return {
      id: createJobId(
        listing.company,
        listing.title,
        `linkedin-${listing.jobId}`
      ),
      company: listing.company,
      boardCompany: company.company,
      title: listing.title,
      location: listing.location,
      description,
      applyUrl: listing.applyUrl,
      source: "linkedin" as const,
      postedAt: listing.postedAt,
      remote: inferRemote(listing.location),
      country: inferCountry(listing.location),
      experienceLevel: inferExperienceLevel(`${listing.title} ${description}`),
      atsScore: null,
    };
  });
}
