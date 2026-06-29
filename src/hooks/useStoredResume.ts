"use client";

import { useSyncExternalStore } from "react";
import type { ParsedResume } from "@/types/resume";

const RESUME_STORAGE_KEY = "job-hub-resume";

let cachedRaw: string | null | undefined;
let cachedSnapshot: ParsedResume | null = null;

function readSnapshot(): ParsedResume | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(RESUME_STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;

    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = null;
      return null;
    }

    const data = JSON.parse(raw);
    cachedSnapshot = data.parsed as ParsedResume;
    return cachedSnapshot;
  } catch {
    cachedRaw = null;
    cachedSnapshot = null;
    return null;
  }
}

export function getStoredResume(): ParsedResume | null {
  return readSnapshot();
}

export function storeResume(parsed: ParsedResume): void {
  const raw = JSON.stringify({
    parsed,
    uploadedAt: new Date().toISOString(),
  });
  localStorage.setItem(RESUME_STORAGE_KEY, raw);
  cachedRaw = raw;
  cachedSnapshot = parsed;
  window.dispatchEvent(new Event("job-hub-resume-change"));
}

export function clearStoredResume(): void {
  localStorage.removeItem(RESUME_STORAGE_KEY);
  cachedRaw = null;
  cachedSnapshot = null;
  window.dispatchEvent(new Event("job-hub-resume-change"));
}

function subscribe(callback: () => void) {
  window.addEventListener("job-hub-resume-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("job-hub-resume-change", callback);
    window.removeEventListener("storage", callback);
  };
}

export function useStoredResume(): ParsedResume | null {
  return useSyncExternalStore(subscribe, readSnapshot, () => null);
}
