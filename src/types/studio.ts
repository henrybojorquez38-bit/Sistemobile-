export type StudioFilesMap = Record<string, string>;

export interface StudioAppProject {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  files: StudioFilesMap;
  githubRepo?: string;
  githubUrl?: string;
  updatedAtMs: number;
}

export interface StudioCheckpoint {
  id: string;
  label: string;
  timestamp: string;
  files: StudioFilesMap;
}

export interface StudioDiagnosisResult {
  summary: string;
  errorsFound: string[];
  missingFeatures: string[];
  restoredHtml: string;
  restoredFiles: StudioFilesMap;
}
