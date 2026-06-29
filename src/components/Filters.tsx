"use client";

import type { JobFilters } from "@/types/filters";
import type { Job } from "@/types/job";
import { DEFAULT_FILTERS } from "@/types/filters";
import {
  getPlatformFilterOptions,
  getUniqueCompanies,
  getUniqueCountries,
} from "@/utils/filter";

interface FiltersProps {
  filters: JobFilters;
  jobs: Job[];
  onChange: (filters: JobFilters) => void;
}

export function Filters({ filters, jobs, onChange }: FiltersProps) {
  const countries = getUniqueCountries(jobs);
  const platforms = getPlatformFilterOptions(jobs);
  const companies = getUniqueCompanies(jobs);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-900">Filters & Sort</h2>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_FILTERS)}
          className="text-xs text-zinc-500 hover:text-zinc-800"
        >
          Clear all
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs font-medium text-zinc-500">Search</span>
          <input
            type="search"
            placeholder="Title, company, keywords..."
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-zinc-500">Company</span>
          <select
            value={filters.company ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                company: e.target.value || null,
              })
            }
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All companies</option>
            {companies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-zinc-500">Platform</span>
          <select
            value={filters.source ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                source: (e.target.value as JobFilters["source"]) || null,
              })
            }
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All platforms</option>
            {platforms.map(({ source, label, count }) => (
              <option key={source} value={source}>
                {label} ({count})
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-zinc-500">Role filter</span>
          <select
            value={filters.relevantRolesOnly ? "relevant" : "all"}
            onChange={(e) =>
              onChange({
                ...filters,
                relevantRolesOnly: e.target.value === "relevant",
              })
            }
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="relevant">Frontend-relevant only</option>
            <option value="all">All roles</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-zinc-500">Quality</span>
          <select
            value={filters.highQualityOnly ? "high" : "all"}
            onChange={(e) =>
              onChange({
                ...filters,
                highQualityOnly: e.target.value === "high",
              })
            }
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="high">High quality only</option>
            <option value="all">Show all matches</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-zinc-500">Min ATS score</span>
          <select
            value={filters.minAtsScore ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                minAtsScore: e.target.value ? Number(e.target.value) : null,
              })
            }
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="">Any score</option>
            <option value="40">40%+</option>
            <option value="60">60%+</option>
            <option value="80">80%+</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-zinc-500">Sort by</span>
          <select
            value={filters.sortBy}
            onChange={(e) =>
              onChange({
                ...filters,
                sortBy: e.target.value as JobFilters["sortBy"],
              })
            }
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="score">ATS score</option>
            <option value="posted_desc">Posted (newest)</option>
            <option value="posted_asc">Posted (oldest)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-zinc-500">Posted within</span>
          <select
            value={filters.postedWithinDays ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                postedWithinDays: e.target.value
                  ? (Number(e.target.value) as JobFilters["postedWithinDays"])
                  : null,
              })
            }
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="">Any time</option>
            <option value="1">Last 1 day</option>
            <option value="3">Last 3 days</option>
            <option value="5">Last 5 days</option>
            <option value="7">Last 7 days</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-zinc-500">Remote</span>
          <select
            value={filters.remote === null ? "" : String(filters.remote)}
            onChange={(e) =>
              onChange({
                ...filters,
                remote:
                  e.target.value === ""
                    ? null
                    : e.target.value === "true",
              })
            }
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All</option>
            <option value="true">Remote only</option>
            <option value="false">On-site only</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-zinc-500">Country</span>
          <select
            value={filters.country ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                country: e.target.value || null,
              })
            }
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-zinc-500">Experience</span>
          <select
            value={filters.experience ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                experience: e.target.value || null,
              })
            }
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All levels</option>
            <option value="junior">Junior</option>
            <option value="mid">Mid</option>
            <option value="senior">Senior</option>
          </select>
        </label>
      </div>
    </div>
  );
}
