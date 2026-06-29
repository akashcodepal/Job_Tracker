"use client";

import type { MatchDetails } from "@/types/job";

interface ScoreBreakdownProps {
  details: MatchDetails;
  requiredSkills?: string[];
  coreRequiredSkills?: string[];
}

export function ScoreBreakdown({
  details,
  requiredSkills = [],
  coreRequiredSkills = [],
}: ScoreBreakdownProps) {
  const genericSkills = requiredSkills.filter(
    (s) => !coreRequiredSkills.includes(s)
  );

  return (
    <div className="mt-2 rounded-lg border border-zinc-100 bg-zinc-50 p-3 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <span className="text-lg font-bold text-blue-600">{details.score}%</span>
          <span className="ml-2 text-zinc-400">overall ATS</span>
        </div>
        <div className="text-zinc-500">
          Role fit: <strong className="text-zinc-700">{details.roleScore}%</strong>
        </div>
        <div className="text-zinc-500">
          Skills: <strong className="text-zinc-700">{details.skillScore}%</strong>
        </div>
      </div>

      <p className="mt-1 text-zinc-500">{details.roleReason}</p>
      <p className="text-zinc-400">
        Final score = skill match × role fit. Irrelevant titles (e.g. Support) score 0.
      </p>

      {coreRequiredSkills.length > 0 && (
        <div className="mt-2">
          <p className="font-medium text-violet-700">
            Core frontend keywords (used for scoring)
          </p>
          <div className="mt-1 flex flex-wrap gap-1">
            {coreRequiredSkills.map((skill) => (
              <span
                key={skill}
                className="rounded bg-violet-100 px-1.5 py-0.5 text-violet-800"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {genericSkills.length > 0 && (
        <div className="mt-2">
          <p className="font-medium text-zinc-500">
            Generic keywords (shown, not scored)
          </p>
          <div className="mt-1 flex flex-wrap gap-1">
            {genericSkills.map((skill) => (
              <span
                key={skill}
                className="rounded bg-zinc-200 px-1.5 py-0.5 text-zinc-600"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {details.matched.length > 0 && (
        <div className="mt-2">
          <p className="font-medium text-emerald-700">Matched</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {details.matched.map((skill) => (
              <span
                key={skill}
                className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800"
              >
                {skill} ✔
              </span>
            ))}
          </div>
        </div>
      )}

      {details.missing.length > 0 && (
        <div className="mt-2">
          <p className="font-medium text-amber-700">Missing core skills</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {details.missing.map((skill) => (
              <span
                key={skill}
                className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800"
              >
                {skill} ✖
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
