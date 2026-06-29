import { onboardCompany } from "../src/discovery/onboard";

function parseArgs(argv: string[]) {
  const args = argv.slice(2);
  let company = "";
  let slug: string | undefined;
  let url: string | undefined;
  let save = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--slug" && args[i + 1]) slug = args[++i];
    else if (args[i] === "--url" && args[i + 1]) url = args[++i];
    else if (args[i] === "--save") save = true;
    else if (!args[i]!.startsWith("--")) company = args[i]!;
  }

  return { company, slug, url, save };
}

async function main() {
  const { company, slug, url, save } = parseArgs(process.argv);

  if (!company) {
    console.error(
      "Usage: npm run discover -- <Company> [--url careersUrl] [--slug board] [--save]"
    );
    process.exit(1);
  }

  console.log(`\n🔍 Onboarding "${company}"...\n`);

  const result = await onboardCompany({ company, slug, careerUrl: url });

  if (result.provider) {
    console.log(`Provider:  ${result.provider}`);
    console.log(`Status:    ${result.status}`);
    if (result.careerUrl) console.log(`Career:    ${result.careerUrl}`);
    if (result.apiUrl) console.log(`API:       ${result.apiUrl}`);
    console.log(`Jobs:      ${result.jobCount}`);
    if (result.notes.length) {
      console.log("\nNotes:");
      result.notes.forEach((n) => console.log(`  · ${n}`));
    }
  }

  if (result.config) {
    console.log("\n── Registry entry ──\n");
    console.log(JSON.stringify(result.config, null, 2));

    if (save) {
      const fs = await import("fs/promises");
      const path = await import("path");
      const configPath = path.join(process.cwd(), "src/config/companies.json");
      const raw = await fs.readFile(configPath, "utf-8");
      const list = JSON.parse(raw) as unknown[];
      const idx = list.findIndex(
        (e) =>
          typeof e === "object" &&
          e !== null &&
          (e as { company?: string }).company === company
      );
      if (idx >= 0) list[idx] = result.config;
      else list.push(result.config);
      await fs.writeFile(configPath, JSON.stringify(list, null, 2) + "\n");
      console.log("\n✓ Saved to src/config/companies.json");
    } else {
      console.log("\nTip: add --save to append/update companies.json");
    }
    process.exit(result.verified ? 0 : 1);
  }

  console.error(`\n✗ ${result.error ?? "Discovery failed"}`);
  process.exit(1);
}

main();
