import type { CompanyConfig } from "@/types/company";
import type { Job } from "@/types/job";
import type { JobProvider, ProviderId } from "@/types/provider";
import { resolveProviderId } from "./companyConfig";

/**
 * Central registry for all ATS providers.
 * Adding a new ATS = implement JobProvider + register() here. No UI changes.
 */
class ProviderRegistryImpl {
  private readonly providers = new Map<ProviderId, JobProvider>();

  register(provider: JobProvider): void {
    this.providers.set(provider.id, provider);
  }

  get(id: ProviderId): JobProvider | undefined {
    return this.providers.get(id);
  }

  getOrThrow(id: ProviderId): JobProvider {
    const provider = this.get(id);
    if (!provider) {
      throw new Error(
        `No provider registered for "${id}". Register it in src/registry/registerProviders.ts`
      );
    }
    return provider;
  }

  list(): JobProvider[] {
    return Array.from(this.providers.values());
  }

  has(id: ProviderId): boolean {
    return this.providers.has(id);
  }

  /** Fetch jobs for a company using its configured provider. */
  async fetch(company: CompanyConfig): Promise<Job[]> {
    const id = resolveProviderId(company);
    const provider = this.getOrThrow(id);
    return provider.fetch(company);
  }
}

export const ProviderRegistry = new ProviderRegistryImpl();

/** @deprecated Use ProviderRegistry.get() */
export function getProvider(id: ProviderId): JobProvider | undefined {
  return ProviderRegistry.get(id);
}

/** @deprecated Use ProviderRegistry.register() */
export function registerProvider(provider: JobProvider): void {
  ProviderRegistry.register(provider);
}
