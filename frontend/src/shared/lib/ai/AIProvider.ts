import type { AnalysisResultPayload } from "./schema";
import type { Job, JobRequirement } from "../../types";

export type ModelAvailability = "unsupported" | "unavailable" | "downloadable" | "downloading" | "available";
export type TranslatorReadiness = "ready" | "pending" | "unavailable";

export interface TranslatorStatus {
  supported: boolean;
  ptToEn: ModelAvailability | "unsupported";
  enToPt: ModelAvailability | "unsupported";
  detector: ModelAvailability | "unsupported";
}

export interface AIInitializeOptions {
  signal?: AbortSignal;
  onDownloadProgress?: (progress: number) => void;
  onStage?: (message: string) => void;
  allowDownload?: boolean;
}

export interface AIProviderStatus {
  availability: ModelAvailability;
  downloadProgress: number | null;
  message: string;
  usesTranslator: boolean;
  translator?: TranslatorStatus;
  translatorReady: boolean;
  translatorReadiness: TranslatorReadiness;
  quota?: {
    contextUsage?: number;
    contextWindow?: number;
  };
}

export interface AnalyzeResumeInput {
  job: Pick<Job, "title" | "company" | "description" | "seniority">;
  requirements: JobRequirement[];
  resumeText: string;
}

export type AnalyzeResumeStage = "translating_input" | "prompting" | "translating_output";

export interface AnalyzeResumeOptions {
  signal?: AbortSignal;
  onStage?: (stage: AnalyzeResumeStage, message: string) => void;
}

export interface AIProvider {
  readonly name: string;
  readonly modelVersion: string;
  readonly usesTranslator: boolean;
  getStatus(): Promise<AIProviderStatus>;
  ensureTranslator(options?: AIInitializeOptions): Promise<void>;
  ensureLanguageModel(options?: AIInitializeOptions): Promise<void>;
  initialize(options?: AIInitializeOptions): Promise<void>;
  analyzeResume(input: AnalyzeResumeInput, options?: AnalyzeResumeOptions): Promise<AnalysisResultPayload>;
  destroy(): void;
}

export class AIProviderError extends Error {
  code: "UNSUPPORTED" | "UNAVAILABLE" | "DOWNLOAD" | "ABORTED" | "PARSE" | "RUNTIME";

  constructor(message: string, code: "UNSUPPORTED" | "UNAVAILABLE" | "DOWNLOAD" | "ABORTED" | "PARSE" | "RUNTIME") {
    super(message);
    this.name = "AIProviderError";
    this.code = code;
  }
}
