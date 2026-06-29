import type { Job } from "@/types/job";

function dedupKey(job: Job): string {
  const url = job.applyUrl.toLowerCase().split(/[?#]/)[0] ?? "";
  if (url.length > 10) return url;

  return [
    job.company.toLowerCase().trim(),
    job.title.toLowerCase().trim(),
    job.location.toLowerCase().trim(),
  ].join("|");
}

function jobQualityScore(job: Job): number {
  let score = 0;
  if (job.description.length > 100) score += 2;
  if (job.postedAt) score += 1;
  if (job.requiredSkills?.length) score += 1;
  return score;
}

/** Merge duplicate listings (same URL or same company+title+location). */
export function deduplicateJobs(jobs: Job[]): Job[] {
  const best = new Map<string, Job>();

  for (const job of jobs) {
    const key = dedupKey(job);
    const existing = best.get(key);
    if (!existing || jobQualityScore(job) > jobQualityScore(existing)) {
      best.set(key, job);
    }
  }

  return Array.from(best.values());
}
