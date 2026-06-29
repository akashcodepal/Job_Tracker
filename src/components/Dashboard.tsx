"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DEFAULT_FILTERS, type JobFilters } from "@/types/filters";
import type { JobsResponse } from "@/types/job";
import type { ParsedResume } from "@/types/resume";
import { useStoredResume } from "@/hooks/useStoredResume";
import {
  filterJobs,
  searchJobs,
  sortJobs,
} from "@/utils/filter";
import { computeStats } from "@/utils/normalize";
import { Header } from "./Header";
import { StatsCards } from "./StatsCards";
import { Filters } from "./Filters";
import { UploadResume } from "./UploadResume";
import { RefreshButton } from "./RefreshButton";
import { JobTable } from "./JobTable";

function buildJobsUrl(resume: ParsedResume | null, matcher: string) {
  const params = new URLSearchParams();
  if (matcher) params.set("matcher", matcher);
  if (resume) params.set("resume", encodeURIComponent(JSON.stringify(resume)));
  return `/api/jobs?${params.toString()}`;
}

export function Dashboard() {
  const [filters, setFilters] = useState<JobFilters>(DEFAULT_FILTERS);
  const resume = useStoredResume();
  const [matcher, setMatcher] = useState<"keyword" | "embedding">("keyword");
  const [hasFetched, setHasFetched] = useState(false);

  const { data, isFetching, error, refetch } = useQuery<JobsResponse>({
    queryKey: ["jobs", resume, matcher],
    queryFn: async () => {
      const url = buildJobsUrl(resume, matcher);
      const response = await fetch(url);
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Failed to fetch jobs");
      return json as JobsResponse;
    },
    enabled: hasFetched,
  });

  const allJobs = data?.jobs ?? [];

  const displayedJobs = useMemo(() => {
    let jobs = filterJobs(allJobs, filters);
    jobs = searchJobs(jobs, filters.search);
    return sortJobs(jobs, filters.sortBy);
  }, [allJobs, filters]);

  const stats = useMemo(() => {
    if (!hasFetched) {
      return { total: 0, averageAts: 0, remote: 0, newToday: 0 };
    }
    return computeStats(displayedJobs);
  }, [displayedJobs, hasFetched]);

  const handleRefresh = useCallback(() => {
    if (hasFetched) {
      refetch();
    } else {
      setHasFetched(true);
    }
  }, [hasFetched, refetch]);

  const handleMatcherChange = useCallback(
    (next: "keyword" | "embedding") => {
      setMatcher(next);
      if (hasFetched) refetch();
    },
    [hasFetched, refetch]
  );

  return (
    <div className="min-h-screen bg-zinc-50">
      <Header />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <RefreshButton
            onRefresh={handleRefresh}
            isLoading={isFetching}
            matcher={matcher}
            onMatcherChange={handleMatcherChange}
          />
          {data?.fetchedAt && (
            <p className="text-xs text-zinc-400">
              Last updated: {new Date(data.fetchedAt).toLocaleString()}
              {hasFetched && allJobs.length > 0 && (
                <span className="ml-2">
                  · {allJobs.length} fetched · {displayedJobs.length} match
                  filters
                </span>
              )}
              {data.sourceCounts && Object.keys(data.sourceCounts).length > 0 && (
                <span className="ml-2">
                  · Sources:{" "}
                  {Object.entries(data.sourceCounts)
                    .map(([source, count]) => `${source} (${count})`)
                    .join(", ")}
                </span>
              )}
            </p>
          )}
        </div>

        {data?.fetchErrors && data.fetchErrors.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <p className="font-medium">Some sources failed to fetch:</p>
            <ul className="mt-1 list-inside list-disc">
              {data.fetchErrors.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        <UploadResume
          resume={resume}
          onChange={() => {
            if (hasFetched) refetch();
          }}
        />

        <StatsCards stats={stats} />

        <Filters
          filters={filters}
          jobs={allJobs}
          onChange={setFilters}
        />

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error instanceof Error ? error.message : "Something went wrong"}
          </div>
        )}

        {!hasFetched ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center">
            <h2 className="text-lg font-semibold text-zinc-900">
              Welcome to Job Hub
            </h2>
            <p className="mt-2 text-zinc-500">
              Upload your resume, then click Refresh Jobs to aggregate listings
              from Greenhouse, Lever, Ashby, and more.
            </p>
          </div>
        ) : isFetching && allJobs.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white p-12 text-center">
            <p className="text-zinc-500">Fetching jobs from ATS platforms...</p>
          </div>
        ) : (
          <JobTable jobs={displayedJobs} totalFetched={allJobs.length} />
        )}
      </main>
    </div>
  );
}
