import type { NextFunction, Request, Response } from "express";
import { created, ok } from "../shared/http/response.js";
import { ValidationError } from "../shared/errors/AppError.js";
import { requirementService } from "./requirement.service.js";
import type {
  createRequirementSchema,
  updateRequirementSchema,
  updateWeightsSchema,
} from "./requirement.validators.js";
import type { z } from "zod";

export const requirementController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await requirementService.list(req.params.id as string);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const body = req.body as z.infer<typeof createRequirementSchema>;
      const data = await requirementService.create(req.params.id as string, body);
      return created(res, data, "Requisito criado com sucesso");
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const body = req.body as z.infer<typeof updateRequirementSchema>;
      const data = await requirementService.update(req.params.id as string, body);
      return ok(res, data, "Requisito atualizado com sucesso");
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await requirementService.remove(req.params.id as string);
      return ok(res, { id: req.params.id }, "Requisito excluído com sucesso");
    } catch (error) {
      next(error);
    }
  },

  async updateWeights(req: Request, res: Response, next: NextFunction) {
    try {
      const body = req.body as z.infer<typeof updateWeightsSchema>;
      const data = await requirementService.updateWeights(req.params.id as string, body.items);
      return ok(res, data, "Pesos atualizados e ranking recalculado");
    } catch (error) {
      next(error);
    }
  },

  async template(_req: Request, res: Response, next: NextFunction) {
    try {
      const buffer = await requirementService.templateBuffer();
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      res.setHeader("Content-Disposition", 'attachment; filename="requisitos-exemplo.xlsx"');
      return res.send(Buffer.from(buffer));
    } catch (error) {
      next(error);
    }
  },

  async parse(req: Request, res: Response, next: NextFunction) {
    try {
      const file = req.file;
      if (!file) {
        throw new ValidationError("Envie um arquivo .xlsx");
      }
      const data = await requirementService.parseExcel(file.buffer);
      return ok(res, data, data.errors.length ? "Planilha lida com erros" : "Planilha validada");
    } catch (error) {
      next(error);
    }
  },

  async importExcel(req: Request, res: Response, next: NextFunction) {
    try {
      const file = req.file;
      if (!file) {
        throw new ValidationError("Envie um arquivo .xlsx");
      }
      const mode = req.body?.mode === "replace" ? "replace" : "append";
      const data = await requirementService.importExcel(req.params.id as string, file.buffer, mode);
      return created(
        res,
        data,
        mode === "replace" ? "Requisitos substituídos pela planilha" : "Requisitos importados da planilha",
      );
    } catch (error) {
      next(error);
    }
  },
};
