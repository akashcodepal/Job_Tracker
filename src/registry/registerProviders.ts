import { AshbyProvider } from "@/providers/ashby";
import { CutshortProvider } from "@/providers/cutshort";
import { GreenhouseProvider } from "@/providers/greenhouse";
import { HiristProvider } from "@/providers/hirist";
import { LeverProvider } from "@/providers/lever";
import { LinkedInProvider } from "@/providers/linkedin";
import { NaukriProvider } from "@/providers/naukri";
import { SmartRecruitersProvider } from "@/providers/smartrecruiters";
import { WorkdayProvider } from "@/providers/workday";
import { ProviderRegistry } from "./ProviderRegistry";

/** Register all built-in ATS providers. Called once at module load. */
export function registerAllProviders(): void {
  const providers = [
    new GreenhouseProvider(),
    new LeverProvider(),
    new WorkdayProvider(),
    new AshbyProvider(),
    new SmartRecruitersProvider(),
    new LinkedInProvider(),
    new NaukriProvider(),
    new HiristProvider(),
    new CutshortProvider(),
  ];

  for (const provider of providers) {
    ProviderRegistry.register(provider);
  }
}

registerAllProviders();
