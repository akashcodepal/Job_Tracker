import { PDFParse } from "pdf-parse";
import type { ParsedResume } from "@/types/resume";
import {
  extractEducationLines,
  extractExperienceLines,
  extractSkillsFromText,
} from "@/utils/skills";

function normalizeResumeText(text: string): string {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\|/g, " | ")
    .replace(/\|[ \t]+/g, "| ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\r\n/g, "\n")
    .trim();
}

export async function parseResumeFromBuffer(
  buffer: Buffer
): Promise<ParsedResume> {
  const parser = new PDFParse({ data: buffer });
  const textResult = await parser.getText();
  await parser.destroy();

  const rawText = normalizeResumeText(textResult.text);

  return {
    rawText,
    skills: extractSkillsFromText(rawText),
    experience: extractExperienceLines(rawText),
    education: extractEducationLines(rawText),
  };
}

export async function parseResumeFromText(text: string): Promise<ParsedResume> {
  const rawText = normalizeResumeText(text);
  return {
    rawText,
    skills: extractSkillsFromText(rawText),
    experience: extractExperienceLines(rawText),
    education: extractEducationLines(rawText),
  };
}
