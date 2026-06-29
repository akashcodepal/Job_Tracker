import type { ProviderId } from "./provider";

/**
 * Verified company registry entry.
 * Onboard via `npm run discover` — runtime only consumes verified configs.
 *
 * @example Greenhouse (onboarded)
 * {
 *   "company": "Stripe",
 *   "provider": "greenhouse",
 *   "careerUrl": "https://boards.greenhouse.io/stripe",
 *   "apiUrl": "https://boards-api.greenhouse.io/v1/boards/stripe/jobs?content=true",
 *   "board": "stripe",
 *   "verified": true,
 *   "verifiedAt": "2026-06-28T12:00:00.000Z",
 *   "enabled": true
 * }
 */
export interface CompanyConfig {
  company: string;
  provider?: ProviderId;
  /** @deprecated Use `provider` */
  ats?: ProviderId;

  /** Public careers page (human-facing) */
  careerUrl?: string;
  /** Machine endpoint used at runtime — API URL or scrape target */
  apiUrl?: string;
  /** Board slug (Greenhouse/Lever/Ashby) — derived during onboarding */
  board?: string;
  /** @deprecated Use `careerUrl` / `apiUrl` */
  url?: string;

  verified?: boolean;
  verifiedAt?: string;
  enabled?: boolean;

  /** LinkedIn / Workday search */
  keywords?: string;
  location?: string;
  employerFilter?: string;
  locationFilter?: string;
  /** Human-readable note from onboarding (why LinkedIn fallback, etc.) */
  notes?: string;
}
