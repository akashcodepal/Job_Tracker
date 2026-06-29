"use client";

import { useRef, useState } from "react";
import type { ParsedResume } from "@/types/resume";
import { clearStoredResume, storeResume } from "@/hooks/useStoredResume";

interface UploadResumeProps {
  resume: ParsedResume | null;
  onChange?: () => void;
}

export function UploadResume({ resume, onChange }: UploadResumeProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/resume", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Upload failed");

      storeResume(data.parsed);
      onChange?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Resume</h2>
          <p className="text-xs text-zinc-500">
            Upload PDF to enable ATS scoring (stored locally)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={loading}
            className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {loading ? "Parsing..." : resume ? "Replace PDF" : "Upload PDF"}
          </button>
          {resume && (
            <button
              type="button"
              onClick={() => {
                clearStoredResume();
                onChange?.();
              }}
              className="rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-50"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {resume && (
        <div className="mt-3 space-y-3">
          <div>
            <p className="text-xs font-medium text-zinc-500">
              Skills ({resume.skills.length})
            </p>
            <div className="mt-1 flex max-h-32 flex-wrap gap-1 overflow-y-auto">
              {resume.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-zinc-500">Experience</p>
              <ul className="mt-1 space-y-1 text-xs text-zinc-600">
                {resume.experience.slice(0, 3).map((line) => (
                  <li key={line}>{line}</li>
                ))}
                {resume.experience.length === 0 && <li>—</li>}
              </ul>
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-500">Education</p>
              <ul className="mt-1 space-y-1 text-xs text-zinc-600">
                {resume.education.slice(0, 2).map((line) => (
                  <li key={line}>{line}</li>
                ))}
                {resume.education.length === 0 && <li>—</li>}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
