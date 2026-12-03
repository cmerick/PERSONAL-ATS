export type Seniority = "INTERNSHIP" | "JUNIOR" | "MID" | "SENIOR" | "SPECIALIST";
export type WorkModel = "ONSITE" | "HYBRID" | "REMOTE";
export type EmploymentType = "CLT" | "PJ" | "INTERNSHIP" | "FREELANCE" | "CONTRACT" | "TEMPORARY";
export type JobStatus = "OPEN" | "PAUSED" | "CLOSED";
export type RequirementKind = "MANDATORY" | "DESIRABLE";
export type RequirementCategory =
  | "PROGRAMMING_LANGUAGE"
  | "FRAMEWORK"
  | "DATABASE"
  | "ARCHITECTURE"
  | "INFRASTRUCTURE_CLOUD"
  | "DEVOPS_TOOLS"
  | "PROFESSIONAL_EXPERIENCE"
  | "EDUCATION"
  | "LANGUAGE"
  | "BEHAVIORAL";
export type ResumeProcessingStatus = "PENDING" | "EXTRACTED" | "NO_TEXT" | "NEEDS_OCR" | "FAILED" | "DUPLICATE";
export type RequirementMatchStatus = "MATCH" | "PARTIAL_MATCH" | "NO_MATCH" | "NOT_EVALUABLE";
export type AnalysisStatus = "PENDING" | "RUNNING" | "COMPLETED" | "FAILED" | "CANCELLED";
export type HumanEvaluationStatus = "PENDING" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "TALENT_POOL";

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  code?: string;
  details?: unknown;
}

export interface JobRequirement {
  id: string;
  jobId: string;
  name: string;
  description: string;
  category: RequirementCategory;
  kind: RequirementKind;
  weight: number;
  normalizedWeight?: number;
  sortOrder: number;
}

export interface Job {
  id: string;
  title: string;
  company: string | null;
  description: string;
  seniority: Seniority;
  workModel: WorkModel;
  employmentType: EmploymentType;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
  requirements?: JobRequirement[];
  _count?: { resumes: number; analyses: number; requirements?: number };
  averageScore?: number | null;
  completedAnalyses?: number;
}

export interface Candidate {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  professionalTitle: string | null;
}

export interface Resume {
  id: string;
  jobId: string;
  candidateId: string | null;
  originalFileName: string;
  fileSizeBytes: number;
  contentHash: string;
  pageCount: number | null;
  processingStatus: ResumeProcessingStatus;
  processingError: string | null;
  importedAt: string;
  hasExtractedText: boolean;
  extractedTextLength: number;
  candidate?: Candidate | null;
  analyses?: AnalysisSummary[];
}

export interface AnalysisSummary {
  id: string;
  status: AnalysisStatus;
  score: number | null;
  createdAt: string;
}

export interface RequirementEvaluation {
  id: string;
  requirementId: string;
  status: RequirementMatchStatus;
  evidence: string | null;
  evidenceSection: string | null;
  confidence: number;
  assignedScore: number;
  requirement?: JobRequirement;
}

export interface ResumeAnalysis {
  id: string;
  jobId: string;
  resumeId: string;
  candidateId: string | null;
  status: AnalysisStatus;
  humanEvaluationStatus: HumanEvaluationStatus;
  score: number | null;
  scoreBreakdown: ScoreBreakdown | null;
  summary: string | null;
  estimatedSeniority: Seniority | null;
  estimatedYears: number | null;
  strengths: string[] | null;
  attentionPoints: string[] | null;
  technologies: Record<string, string[]> | null;
  education: unknown;
  relevantExperiences: string[] | null;
  overallCompatibility: string | null;
  humanReviewRecommended: boolean | null;
  humanReviewReason: string | null;
  modelName: string | null;
  modelVersion: string | null;
  criteriaVersion: string;
  createdAt: string;
  completedAt: string | null;
  candidate?: Candidate | null;
  evaluations?: RequirementEvaluation[];
  logs?: Array<{ id: string; step: string; level: string; message: string; createdAt: string }>;
  resume?: {
    id: string;
    originalFileName: string;
    processingStatus: ResumeProcessingStatus;
    pageCount?: number | null;
    importedAt?: string;
    hasExtractedText?: boolean;
  } | null;
}

export interface ScoreBreakdown {
  criteriaVersion: string;
  baseScore: number;
  mandatoryMultiplier: number;
  seniorityAdjustment: number;
  finalScore: number;
  mandatory: {
    total: number;
    matched: number;
    partial: number;
    missing: number;
    inconclusive: number;
    coverage: number | null;
  };
  desirable: {
    total: number;
    matched: number;
    partial: number;
    missing: number;
    inconclusive: number;
  };
  seniority: {
    expected: Seniority;
    estimated: Seniority | null;
    delta: number | null;
    adjustment: number;
  };
  items: Array<{
    requirementId: string;
    name: string;
    kind: RequirementKind;
    status: RequirementMatchStatus;
    points: number;
    includedInScore: boolean;
  }>;
  justification: string[];
}

export interface RankingItem {
  position: number;
  analysisId: string;
  resumeId: string;
  candidateId: string | null;
  name: string;
  professionalTitle: string | null;
  estimatedSeniority: Seniority | null;
  estimatedYears: number | null;
  score: number | null;
  mandatoryMatched: number;
  mandatoryTotal: number;
  strengths: string[];
  attentionPoints: string[];
  status: AnalysisStatus;
  humanEvaluationStatus: HumanEvaluationStatus;
  humanReviewRecommended: boolean | null;
  overallCompatibility: string | null;
}

export interface JobDashboard {
  job: Pick<Job, "id" | "title" | "company" | "seniority" | "status">;
  totals: {
    imported: number;
    analyzed: number;
    pending: number;
    averageScore: number | null;
    maxScore: number | null;
    highAdherence: number;
  };
  ranking: Array<{ analysisId: string; name: string; score: number }>;
  bands: { HIGH: number; GOOD: number; MODERATE: number; LOW: number };
  requirementComparison: Array<{
    id: string;
    name: string;
    kind: RequirementKind;
    category: RequirementCategory;
    matchPercent: number;
    partialPercent: number;
  }>;
  seniorityDistribution: Record<string, number>;
}

export interface OverviewDashboard {
  jobs: number;
  openJobs: number;
  resumes: number;
  analyses: number;
  completedAnalyses: number;
  averageScore: number | null;
  highAdherence: number;
  recentJobs: Job[];
}
