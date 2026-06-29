import { NextRequest, NextResponse } from "next/server";
import { fetchAllJobs } from "@/services/aggregator";
import type { ParsedResume } from "@/types/resume";
import { sortJobs } from "@/utils/filter";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const matcher = searchParams.get("matcher") as "keyword" | "embedding" | null;
    const resumeParam = searchParams.get("resume");

    let resume: ParsedResume | null = null;
    if (resumeParam) {
      try {
        resume = JSON.parse(decodeURIComponent(resumeParam)) as ParsedResume;
      } catch {
        return NextResponse.json(
          { error: "Invalid resume data" },
          { status: 400 }
        );
      }
    }

    const result = await fetchAllJobs({
      resume,
      matcher: matcher ?? "keyword",
    });

    const jobs = sortJobs(result.jobs, "score");

    return NextResponse.json({
      ...result,
      jobs,
    });
  } catch (error) {
    console.error("Jobs API error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to fetch jobs",
      },
      { status: 500 }
    );
  }
}
