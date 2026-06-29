export interface ParsedResume {
  rawText: string;
  skills: string[];
  experience: string[];
  education: string[];
}

export interface ResumeStore {
  parsed: ParsedResume;
  uploadedAt: string;
}
