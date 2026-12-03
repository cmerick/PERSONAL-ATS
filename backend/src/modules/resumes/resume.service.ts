import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { env, maxFileSizeBytes } from "../../config/env.js";
import { ConflictError, NotFoundError, ValidationError } from "../shared/errors/AppError.js";
import { sha256 } from "../shared/utils/hash.js";
import { extractEmail, extractPhone } from "../shared/utils/identity.js";
import { jobService } from "../jobs/job.service.js";
import { candidateService } from "../candidates/candidate.service.js";
import { extractPdfText } from "./pdfExtractor.js";
import { resumeRepository } from "./resume.repository.js";

function isPdf(file: Express.Multer.File) {
  const mimeOk = file.mimetype === "application/pdf";
  const nameOk = file.originalname.toLowerCase().endsWith(".pdf");
  const magic = file.buffer.subarray(0, 5).toString("utf8") === "%PDF-";
  return mimeOk && nameOk && magic;
}

function toPublicResume<T extends { extractedText?: string | null; storagePath?: string }>(resume: T) {
  const { extractedText, storagePath: _storagePath, ...rest } = resume;
  return {
    ...rest,
    hasExtractedText: Boolean(extractedText && extractedText.trim().length > 0),
    extractedTextLength: extractedText?.length ?? 0,
  };
}

export const resumeService = {
  async list(jobId: string) {
    await jobService.getById(jobId);
    const resumes = await resumeRepository.listByJob(jobId);
    return resumes.map((resume) => toPublicResume(resume));
  },

  async getById(id: string, options?: { includeText?: boolean }) {
    const resume = await resumeRepository.findById(id);
    if (!resume) {
      throw new NotFoundError("Currículo não encontrado");
    }
    if (options?.includeText) {
      return resume;
    }
    return toPublicResume(resume);
  },

  async getFile(id: string) {
    const resume = await resumeRepository.findById(id);
    if (!resume) {
      throw new NotFoundError("Currículo não encontrado");
    }
    return resume;
  },

  async getExtractedText(id: string) {
    const resume = await resumeRepository.findById(id);
    if (!resume) {
      throw new NotFoundError("Currículo não encontrado");
    }
    return {
      id: resume.id,
      jobId: resume.jobId,
      originalFileName: resume.originalFileName,
      processingStatus: resume.processingStatus,
      processingError: resume.processingError,
      extractedText: resume.extractedText ?? "",
      pageCount: resume.pageCount,
    };
  },

  async importMany(jobId: string, files: Express.Multer.File[]) {
    await jobService.getById(jobId);

    if (!files.length) {
      throw new ValidationError("Envie ao menos um arquivo PDF");
    }

    const destination = path.resolve(env.UPLOAD_DIR, jobId);
    await mkdir(destination, { recursive: true });

    const imported = [];

    for (const file of files) {
      if (!isPdf(file)) {
        imported.push({
          originalFileName: file.originalname,
          status: "REJECTED" as const,
          reason: "Apenas arquivos PDF válidos são aceitos",
        });
        continue;
      }

      if (file.size > maxFileSizeBytes) {
        imported.push({
          originalFileName: file.originalname,
          status: "REJECTED" as const,
          reason: `Arquivo excede ${env.MAX_FILE_SIZE_MB} MB`,
        });
        continue;
      }

      const contentHash = sha256(file.buffer);
      const existing = await resumeRepository.findByHash(jobId, contentHash);
      if (existing) {
        imported.push({
          originalFileName: file.originalname,
          status: "DUPLICATE" as const,
          reason: "Currículo duplicado para esta vaga",
          resumeId: existing.id,
        });
        continue;
      }

      const extraction = await extractPdfText(file.buffer);
      const storedName = `${randomUUID()}.pdf`;
      const storagePath = path.join(destination, storedName);
      await writeFile(storagePath, file.buffer);

      const email = extraction.text ? extractEmail(extraction.text) : null;
      const phone = extraction.text ? extractPhone(extraction.text) : null;
      const candidate = await candidateService.findOrCreate({ email, phone });

      const resume = await resumeRepository.create({
        originalFileName: file.originalname,
        storagePath,
        mimeType: "application/pdf",
        fileSizeBytes: file.size,
        contentHash,
        extractedText: extraction.text || null,
        pageCount: extraction.pageCount,
        processingStatus: extraction.status,
        processingError: extraction.error ?? null,
        job: { connect: { id: jobId } },
        candidate: { connect: { id: candidate.id } },
      });

      imported.push({
        originalFileName: file.originalname,
        status: extraction.status,
        reason: extraction.error ?? null,
        resume: toPublicResume(resume),
      });
    }

    return imported;
  },

  async remove(id: string) {
    const resume = await resumeRepository.findById(id);
    if (!resume) {
      throw new NotFoundError("Currículo não encontrado");
    }

    await resumeRepository.delete(id);
    try {
      await unlink(resume.storagePath);
    } catch {
      // arquivo já ausente
    }

    return { id };
  },

  assertAnalyzable(resume: { processingStatus: string; extractedText?: string | null }) {
    if (resume.processingStatus === "NEEDS_OCR") {
      throw new ConflictError("Este PDF é digitalizado e precisa de OCR antes da análise");
    }
    if (resume.processingStatus !== "EXTRACTED" || !resume.extractedText?.trim()) {
      throw new ConflictError("O currículo não possui texto extraível para análise");
    }
  },
};
