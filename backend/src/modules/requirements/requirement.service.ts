import { NotFoundError, ValidationError } from "../shared/errors/AppError.js";
import { jobService } from "../jobs/job.service.js";
import { analysisService } from "../analyses/analysis.service.js";
import { normalizeWeights } from "../analyses/weightNormalization.js";
import { requirementRepository } from "./requirement.repository.js";
import {
  assertParseSucceeded,
  buildRequirementsWorkbook,
  parseRequirementsWorkbook,
  workbookToBuffer,
} from "./requirementExcel.js";
import type { createRequirementSchema, updateRequirementSchema } from "./requirement.validators.js";
import type { z } from "zod";

type CreateRequirementInput = z.infer<typeof createRequirementSchema>;
type UpdateRequirementInput = z.infer<typeof updateRequirementSchema>;

export const requirementService = {
  async list(jobId: string) {
    await jobService.getById(jobId);
    const requirements = await requirementRepository.listByJob(jobId);
    const weights = normalizeWeights(requirements);
    return requirements.map((item) => ({ ...item, normalizedWeight: weights[item.id] ?? 0 }));
  },

  async create(jobId: string, input: CreateRequirementInput) {
    await jobService.getById(jobId);
    const existing = await requirementRepository.listByJob(jobId);
    return requirementRepository.create({
      ...input,
      sortOrder: existing.length,
      job: { connect: { id: jobId } },
    });
  },

  async update(id: string, input: UpdateRequirementInput) {
    const requirement = await requirementRepository.findById(id);
    if (!requirement) {
      throw new NotFoundError("Requisito não encontrado");
    }
    return requirementRepository.update(id, input);
  },

  async remove(id: string) {
    const requirement = await requirementRepository.findById(id);
    if (!requirement) {
      throw new NotFoundError("Requisito não encontrado");
    }
    await requirementRepository.delete(id);
    return requirement;
  },

  async updateWeights(jobId: string, items: Array<{ id: string; weight: number }>) {
    const requirements = await this.list(jobId);
    const requirementIds = new Set(requirements.map((item) => item.id));
    const unknown = items.filter((item) => !requirementIds.has(item.id));
    if (unknown.length > 0) {
      throw new ValidationError("Um ou mais requisitos não pertencem a esta vaga");
    }

    await requirementRepository.updateWeights(items);
    await analysisService.recalculateJobScores(jobId);
    return this.list(jobId);
  },

  async parseExcel(buffer: Buffer) {
    const parsed = await parseRequirementsWorkbook(buffer);
    return {
      requirements: parsed.requirements,
      errors: parsed.errors,
      importedCount: parsed.requirements.length,
    };
  },

  async importExcel(jobId: string, buffer: Buffer, mode: "append" | "replace" = "append") {
    await jobService.getById(jobId);
    const parsed = await parseRequirementsWorkbook(buffer);
    const requirements = assertParseSucceeded(parsed);
    await requirementRepository.importMany(jobId, requirements, mode);
    await analysisService.recalculateJobScores(jobId);
    return {
      requirements: await this.list(jobId),
      importedCount: requirements.length,
      mode,
    };
  },

  async templateBuffer() {
    const workbook = await buildRequirementsWorkbook();
    return workbookToBuffer(workbook);
  },
};
