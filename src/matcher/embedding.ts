import type { Job } from "@/types/job";
import type { ParsedResume } from "@/types/resume";
import { scoreJobWithKeywords, finalizeEmbeddingScore } from "./keyword";

type FeatureExtractor = (
  text: string,
  options: { pooling: string; normalize: boolean }
) => Promise<{ data: Float32Array | number[] }>;

let extractorPromise: Promise<FeatureExtractor> | null = null;

async function getExtractor(): Promise<FeatureExtractor> {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      const { pipeline } = await import("@xenova/transformers");
      return pipeline(
        "feature-extraction",
        "Xenova/all-MiniLM-L6-v2"
      ) as Promise<FeatureExtractor>;
    })();
  }
  return extractorPromise;
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

async function embedText(
  extractor: FeatureExtractor,
  text: string
): Promise<number[]> {
  const truncated = text.slice(0, 8000);
  const output = await extractor(truncated, {
    pooling: "mean",
    normalize: true,
  });
  return Array.from(output.data as Float32Array);
}

export async function scoreJobsWithEmbeddingMatcher(
  jobs: Job[],
  resume: ParsedResume
): Promise<Job[]> {
  const extractor = await getExtractor();

  const scored = await Promise.all(
    jobs.map(async (job) => {
      const resumeText = [
        resume.rawText,
        resume.skills.join(" "),
        resume.experience.join(" "),
      ].join("\n");

      const jobText = [job.title, job.description, job.location].join("\n");

      const [resumeVec, jobVec] = await Promise.all([
        embedText(extractor, resumeText),
        embedText(extractor, jobText),
      ]);

      const similarity = cosineSimilarity(resumeVec, jobVec);
      const embeddingScore = Math.round(
        Math.max(0, Math.min(1, similarity)) * 100
      );

      const keywordDetails = scoreJobWithKeywords(job, resume);
      const details = finalizeEmbeddingScore(job, embeddingScore, keywordDetails);

      return {
        ...job,
        atsScore: details.score,
        matchDetails: details,
      };
    })
  );

  return scored;
}
