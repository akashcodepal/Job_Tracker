"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  createColumnHelper,
} from "@tanstack/react-table";
import type { Job } from "@/types/job";
import { formatJobExperience } from "@/utils/roleMatch";
import { SOURCE_LABELS } from "@/utils/filter";
import { ScoreBreakdown } from "./ScoreBreakdown";

interface JobTableProps {
  jobs: Job[];
  totalFetched?: number;
}

const PAGE_SIZE_OPTIONS = [25, 50, 100] as const;

const columnHelper = createColumnHelper<Job>();

function formatDate(date: string | null): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-zinc-400">—</span>;

  const color =
    score >= 80
      ? "bg-emerald-100 text-emerald-800"
      : score >= 50
        ? "bg-amber-100 text-amber-800"
        : "bg-red-100 text-red-800";

  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${color}`}>
      {score}%
    </span>
  );
}

function RequiredSkillsPreview({
  skills,
  coreSkills,
}: {
  skills: string[];
  coreSkills: string[];
}) {
  const display = coreSkills.length > 0 ? coreSkills : skills;
  if (display.length === 0) {
    return <span className="text-zinc-400">—</span>;
  }

  const preview = display.slice(0, 3);
  const remaining = display.length - preview.length;

  return (
    <div className="flex flex-wrap gap-1">
      {preview.map((skill) => (
        <span
          key={skill}
          className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] text-violet-700"
        >
          {skill}
        </span>
      ))}
      {remaining > 0 && (
        <span className="text-[10px] text-zinc-400">+{remaining}</span>
      )}
    </div>
  );
}

export function JobTable({ jobs, totalFetched }: JobTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 25 });

  useEffect(() => {
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, [jobs.length]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("company", {
        header: "Company",
        cell: (info) => (
          <span className="font-medium text-zinc-900">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor("title", {
        header: "Role",
        cell: (info) => (
          <span className="text-zinc-700">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor("location", {
        header: "Location",
        cell: (info) => (
          <span className="text-zinc-600">
            {info.getValue()}
            {info.row.original.remote && (
              <span className="ml-1 rounded bg-emerald-50 px-1 text-[10px] text-emerald-700">
                Remote
              </span>
            )}
          </span>
        ),
      }),
      columnHelper.accessor("postedAt", {
        header: "Posted",
        cell: (info) => (
          <span className="text-zinc-500">{formatDate(info.getValue())}</span>
        ),
      }),
      columnHelper.accessor("experienceLevel", {
        header: "Experience",
        cell: (info) => (
          <span className="text-zinc-600">
            {formatJobExperience(info.row.original)}
          </span>
        ),
      }),
      columnHelper.display({
        id: "required",
        header: "Core skills",
        cell: ({ row }) => (
          <RequiredSkillsPreview
            skills={row.original.requiredSkills ?? []}
            coreSkills={row.original.coreRequiredSkills ?? []}
          />
        ),
      }),
      columnHelper.accessor("source", {
        header: "Platform",
        cell: (info) => (
          <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
            {SOURCE_LABELS[info.getValue()] ?? info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("atsScore", {
        header: "ATS",
        cell: (info) => <ScoreBadge score={info.getValue()} />,
      }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <a
              href={row.original.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              Apply
            </a>
            <button
              type="button"
              onClick={() =>
                setExpandedId(
                  expandedId === row.original.id ? null : row.original.id
                )
              }
              className="text-xs text-zinc-500 hover:text-zinc-800"
            >
              {expandedId === row.original.id ? "Hide" : "Details"}
            </button>
          </div>
        ),
      }),
    ],
    [expandedId]
  );

  const table = useReactTable({
    data: jobs,
    columns,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  if (jobs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center">
        <p className="text-zinc-500">
          No jobs match your filters.
          {totalFetched && totalFetched > 0 ? (
            <>
              {" "}
              {totalFetched} jobs were fetched — try{" "}
              <strong>Quality → Show all matches</strong>,{" "}
              <strong>Country → All countries</strong>, or{" "}
              <strong>Role filter → All roles</strong>.
            </>
          ) : (
            <> Try clearing filters or refresh jobs.</>
          )}
        </p>
      </div>
    );
  }

  const { pageIndex, pageSize } = table.getState().pagination;
  const start = pageIndex * pageSize + 1;
  const end = Math.min((pageIndex + 1) * pageSize, jobs.length);

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3">
        <p className="text-sm text-zinc-600">
          Page {pageIndex + 1} of {table.getPageCount()} · showing {start}–{end}{" "}
          of {jobs.length} jobs that match your filters
          {totalFetched !== undefined && totalFetched !== jobs.length && (
            <span className="text-zinc-400">
              {" "}
              · {totalFetched} total fetched
            </span>
          )}
        </p>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-zinc-500">
            Rows per page
            <select
              value={pageSize}
              onChange={(e) => {
                table.setPageSize(Number(e.target.value));
                table.setPageIndex(0);
              }}
              className="rounded border border-zinc-200 px-2 py-1 text-sm text-zinc-700"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="rounded border border-zinc-200 px-2 py-1 text-xs disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-zinc-500">
            Page {pageIndex + 1} of {table.getPageCount()}
          </span>
          <button
            type="button"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="rounded border border-zinc-200 px-2 py-1 text-xs disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-zinc-200">
          <thead className="bg-zinc-50">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {table.getRowModel().rows.map((row) => (
              <Fragment key={row.id}>
                <tr className="hover:bg-zinc-50/50">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 text-sm">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </td>
                  ))}
                </tr>
                {expandedId === row.original.id && (
                  <tr>
                    <td colSpan={columns.length} className="px-4 pb-3">
                      {row.original.matchDetails ? (
                        <ScoreBreakdown
                          details={row.original.matchDetails}
                          requiredSkills={row.original.requiredSkills}
                          coreRequiredSkills={row.original.coreRequiredSkills}
                        />
                      ) : (
                        <div className="rounded-lg border border-zinc-100 bg-zinc-50 p-3 text-xs">
                          {row.original.roleScore !== undefined && (
                            <p className="text-zinc-600">
                              Role fit:{" "}
                              <strong>{row.original.roleScore}%</strong>
                              {row.original.roleExcluded && (
                                <span className="ml-2 text-red-600">
                                  (excluded role type)
                                </span>
                              )}
                            </p>
                          )}
                          {(row.original.coreRequiredSkills ?? []).length >
                            0 && (
                            <div className="mt-2">
                              <p className="font-medium text-violet-700">
                                Core frontend keywords
                              </p>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {row.original.coreRequiredSkills!.map(
                                  (skill) => (
                                    <span
                                      key={skill}
                                      className="rounded bg-violet-100 px-1.5 py-0.5 text-violet-800"
                                    >
                                      {skill}
                                    </span>
                                  )
                                )}
                              </div>
                            </div>
                          )}
                          <p className="mt-2 text-zinc-400">
                            Upload a resume to see ATS match score
                          </p>
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
