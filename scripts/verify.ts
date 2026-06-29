import companiesJson from "../src/config/companies.json";
import { verifyCompanyConfig } from "../src/discovery/onboard";
import {
  loadCompanyRegistry,
  normalizeCompanyConfig,
} from "../src/registry/companyConfig";
import type { CompanyConfig } from "../src/types/company";
import type { ProviderId } from "../src/types/provider";

function parseArgs(argv: string[]) {
  const args = argv.slice(2);
  let name = "";
  for (const arg of args) {
    if (!arg.startsWith("--")) name = arg;
  }
  return { name };
}

async function main() {
  const { name } = parseArgs(process.argv);
  const registry = loadCompanyRegistry(
    companiesJson as (CompanyConfig & { ats?: ProviderId })[]
  );

  const targets = name
    ? registry.filter((c) => c.company.toLowerCase() === name.toLowerCase())
    : registry.slice(0, 1);

  if (!targets.length) {
    console.error(
      name
        ? `Company "${name}" not found in companies.json`
        : "Usage: npm run verify -- <CompanyName>"
    );
    process.exit(1);
  }

  let failed = 0;
  for (const company of targets) {
    console.log(`\nVerifying "${company.company}" (${company.provider})...\n`);
    const result = await verifyCompanyConfig(company);

    console.log(`Status:    ${result.status}`);
    console.log(`Reachable: ${result.reachable}`);
    console.log(`Jobs:      ${result.jobCount}`);
    console.log(`Verified:  ${result.verified}`);

    if (result.error) {
      console.error(`Error:     ${result.error}`);
      failed++;
    } else {
      console.log("\n✓ Endpoint OK");
    }
  }

  process.exit(failed > 0 ? 1 : 0);
}

main();
