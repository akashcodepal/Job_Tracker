#!/usr/bin/env npx tsx
/** One-off probe script — tests ATS endpoints for failed companies */
import axios from "axios";

const FAILED = [
  "hashicorp", "shopify", "canva", "nutanix", "rippling",
  "freshworks", "meesho", "chargebee", "browserstack", "razorpay",
];

async function gh(slug: string) {
  try {
    const { status, data } = await axios.get<{ jobs?: unknown[] }>(
      `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`,
      { timeout: 10000, validateStatus: () => true }
    );
    return { ok: status === 200, count: data.jobs?.length ?? 0, status };
  } catch { return { ok: false, count: 0, status: 0 }; }
}

async function lever(slug: string) {
  try {
    const { status, data } = await axios.get<unknown[]>(
      `https://api.lever.co/v0/postings/${slug}?mode=json`,
      { timeout: 10000, validateStatus: () => true }
    );
    return { ok: status === 200 && Array.isArray(data), count: Array.isArray(data) ? data.length : 0, status };
  } catch { return { ok: false, count: 0, status: 0 }; }
}

async function ashby(slug: string) {
  try {
    const { status, data } = await axios.get<{ jobs?: unknown[] }>(
      `https://api.ashbyhq.com/posting-api/job-board/${slug}`,
      { timeout: 10000, validateStatus: () => true }
    );
    return { ok: status === 200, count: data.jobs?.length ?? 0, status };
  } catch { return { ok: false, count: 0, status: 0 }; }
}

async function sr(slug: string) {
  try {
    const { status, data } = await axios.get<{ content?: unknown[] }>(
      `https://api.smartrecruiters.com/v1/companies/${slug}/postings`,
      { timeout: 10000, validateStatus: () => true }
    );
    return { ok: status === 200, count: data.content?.length ?? 0, status };
  } catch { return { ok: false, count: 0, status: 0 }; }
}

const SLUG_VARIANTS: Record<string, string[]> = {
  hashicorp: ["hashicorp", "ibm", "hashicorpinc"],
  shopify: ["shopify", "shopifycareers"],
  canva: ["canva", "canvalife"],
  nutanix: ["nutanix", "nutanixcareers"],
  rippling: ["rippling", "Rippling"],
  freshworks: ["freshworks", "Freshworks"],
  meesho: ["meesho", "Meesho"],
  chargebee: ["chargebee", "chargebeeinc"],
  browserstack: ["browserstack", "BrowserStack"],
  razorpay: ["razorpay", "Razorpay"],
};

async function main() {
  for (const name of FAILED) {
    console.log(`\n=== ${name} ===`);
    const slugs = SLUG_VARIANTS[name] ?? [name];
    for (const slug of slugs) {
      const g = await gh(slug);
      if (g.ok) console.log(`  GH ${slug}: ${g.count} jobs`);
      const l = await lever(slug);
      if (l.ok) console.log(`  Lever ${slug}: ${l.count} jobs`);
      const a = await ashby(slug);
      if (a.ok) console.log(`  Ashby ${slug}: ${a.count} jobs`);
      const s = await sr(slug);
      if (s.ok) console.log(`  SmartRecruiters ${slug}: ${s.count} jobs`);
    }
  }
}

main();
