import fs from "fs/promises";
import path from "path";
import companiesJson from "../src/config/companies.json";
import { verifyCompanyConfig } from "../src/discovery/onboard";
import { loadCompanyRegistry } from "../src/registry/companyConfig";
import type { CompanyConfig } from "../src/types/company";
import type { ProviderId } from "../src/types/provider";

const CAREER_PROVIDERS = new Set<ProviderId>([
  "greenhouse",
  "lever",
  "workday",
  "ashby",
]);

async function main() {
  const registry = loadCompanyRegistry(
    companiesJson as (CompanyConfig & { ats?: ProviderId })[]
  );

  const careerEntries = registry.filter(
    (c) => c.provider && CAREER_PROVIDERS.has(c.provider)
  );

  console.log(`\nRe-verifying ${careerEntries.length} career portal entries...\n`);

  let ok = 0;
  let failed = 0;
  const updated: CompanyConfig[] = [...registry];

  for (const company of careerEntries) {
    const result = await verifyCompanyConfig(company);
    const icon = result.verified ? "✓" : "✗";
    console.log(
      `${icon} ${company.company.padEnd(24)} ${company.provider?.padEnd(12)} jobs=${result.jobCount}  ${result.status}`
    );

    const idx = updated.findIndex(
      (c) => c.company === company.company && c.provider === company.provider
    );
    if (idx >= 0) {
      updated[idx] = {
        ...updated[idx],
        verified: result.verified,
        verifiedAt: result.verifiedAt,
        enabled: result.verified ? updated[idx].enabled !== false : false,
      };
    }

    if (result.verified) ok++;
    else failed++;
  }

  const configPath = path.join(process.cwd(), "src/config/companies.json");
  await fs.writeFile(configPath, JSON.stringify(updated, null, 2) + "\n");

  console.log(`\nDone: ${ok} verified, ${failed} failed/disabled`);
  console.log("Updated verified flags in companies.json\n");
  process.exit(failed > 0 ? 1 : 0);
}

main();
