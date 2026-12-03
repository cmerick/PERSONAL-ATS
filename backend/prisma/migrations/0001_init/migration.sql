-- CreateEnum
CREATE TYPE "Seniority" AS ENUM ('INTERNSHIP', 'JUNIOR', 'MID', 'SENIOR', 'SPECIALIST');

-- CreateEnum
CREATE TYPE "WorkModel" AS ENUM ('ONSITE', 'HYBRID', 'REMOTE');

-- CreateEnum
CREATE TYPE "EmploymentType" AS ENUM ('CLT', 'PJ', 'INTERNSHIP', 'FREELANCE', 'CONTRACT', 'TEMPORARY');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('OPEN', 'PAUSED', 'CLOSED');

-- CreateEnum
CREATE TYPE "RequirementKind" AS ENUM ('MANDATORY', 'DESIRABLE');

-- CreateEnum
CREATE TYPE "RequirementCategory" AS ENUM ('PROGRAMMING_LANGUAGE', 'FRAMEWORK', 'DATABASE', 'ARCHITECTURE', 'INFRASTRUCTURE_CLOUD', 'DEVOPS_TOOLS', 'PROFESSIONAL_EXPERIENCE', 'EDUCATION', 'LANGUAGE', 'BEHAVIORAL');

-- CreateEnum
CREATE TYPE "ResumeProcessingStatus" AS ENUM ('PENDING', 'EXTRACTED', 'NO_TEXT', 'NEEDS_OCR', 'FAILED', 'DUPLICATE');

-- CreateEnum
CREATE TYPE "RequirementMatchStatus" AS ENUM ('MATCH', 'PARTIAL_MATCH', 'NO_MATCH', 'NOT_EVALUABLE');

-- CreateEnum
CREATE TYPE "AnalysisStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "HumanEvaluationStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'TALENT_POOL');

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "company" TEXT,
    "description" TEXT NOT NULL,
    "seniority" "Seniority" NOT NULL,
    "workModel" "WorkModel" NOT NULL,
    "employmentType" "EmploymentType" NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobRequirement" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "RequirementCategory" NOT NULL,
    "kind" "RequirementKind" NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobRequirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Candidate" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "city" TEXT,
    "state" TEXT,
    "professionalTitle" TEXT,
    "identityKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Candidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Resume" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "candidateId" TEXT,
    "originalFileName" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "contentHash" TEXT NOT NULL,
    "extractedText" TEXT,
    "pageCount" INTEGER,
    "processingStatus" "ResumeProcessingStatus" NOT NULL DEFAULT 'PENDING',
    "processingError" TEXT,
    "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Resume_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResumeAnalysis" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "resumeId" TEXT NOT NULL,
    "candidateId" TEXT,
    "status" "AnalysisStatus" NOT NULL DEFAULT 'PENDING',
    "humanEvaluationStatus" "HumanEvaluationStatus" NOT NULL DEFAULT 'PENDING',
    "score" DOUBLE PRECISION,
    "scoreBreakdown" JSONB,
    "aiPayload" JSONB,
    "summary" TEXT,
    "estimatedSeniority" "Seniority",
    "estimatedYears" DOUBLE PRECISION,
    "strengths" JSONB,
    "attentionPoints" JSONB,
    "technologies" JSONB,
    "education" JSONB,
    "relevantExperiences" JSONB,
    "overallCompatibility" TEXT,
    "humanReviewRecommended" BOOLEAN,
    "humanReviewReason" TEXT,
    "modelName" TEXT,
    "modelVersion" TEXT,
    "criteriaVersion" TEXT NOT NULL DEFAULT '1.0.0',
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResumeAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequirementEvaluation" (
    "id" TEXT NOT NULL,
    "analysisId" TEXT NOT NULL,
    "requirementId" TEXT NOT NULL,
    "status" "RequirementMatchStatus" NOT NULL,
    "evidence" TEXT,
    "evidenceSection" TEXT,
    "confidence" DOUBLE PRECISION NOT NULL,
    "assignedScore" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RequirementEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateNote" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "jobId" TEXT,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CandidateNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnalysisLog" (
    "id" TEXT NOT NULL,
    "analysisId" TEXT NOT NULL,
    "step" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "durationMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnalysisLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Candidate_identityKey_key" ON "Candidate"("identityKey");
CREATE INDEX "Candidate_email_idx" ON "Candidate"("email");
CREATE INDEX "JobRequirement_jobId_idx" ON "JobRequirement"("jobId");
CREATE UNIQUE INDEX "Resume_jobId_contentHash_key" ON "Resume"("jobId", "contentHash");
CREATE INDEX "Resume_jobId_idx" ON "Resume"("jobId");
CREATE INDEX "Resume_candidateId_idx" ON "Resume"("candidateId");
CREATE INDEX "Resume_contentHash_idx" ON "Resume"("contentHash");
CREATE INDEX "ResumeAnalysis_jobId_score_idx" ON "ResumeAnalysis"("jobId", "score");
CREATE INDEX "ResumeAnalysis_resumeId_idx" ON "ResumeAnalysis"("resumeId");
CREATE INDEX "ResumeAnalysis_candidateId_idx" ON "ResumeAnalysis"("candidateId");
CREATE INDEX "ResumeAnalysis_status_idx" ON "ResumeAnalysis"("status");
CREATE UNIQUE INDEX "RequirementEvaluation_analysisId_requirementId_key" ON "RequirementEvaluation"("analysisId", "requirementId");
CREATE INDEX "RequirementEvaluation_requirementId_idx" ON "RequirementEvaluation"("requirementId");
CREATE INDEX "CandidateNote_candidateId_idx" ON "CandidateNote"("candidateId");
CREATE INDEX "AnalysisLog_analysisId_idx" ON "AnalysisLog"("analysisId");

-- AddForeignKey
ALTER TABLE "JobRequirement" ADD CONSTRAINT "JobRequirement_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ResumeAnalysis" ADD CONSTRAINT "ResumeAnalysis_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ResumeAnalysis" ADD CONSTRAINT "ResumeAnalysis_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "Resume"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ResumeAnalysis" ADD CONSTRAINT "ResumeAnalysis_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RequirementEvaluation" ADD CONSTRAINT "RequirementEvaluation_analysisId_fkey" FOREIGN KEY ("analysisId") REFERENCES "ResumeAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RequirementEvaluation" ADD CONSTRAINT "RequirementEvaluation_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "JobRequirement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CandidateNote" ADD CONSTRAINT "CandidateNote_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AnalysisLog" ADD CONSTRAINT "AnalysisLog_analysisId_fkey" FOREIGN KEY ("analysisId") REFERENCES "ResumeAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;
