import type { NextFunction, Request, Response } from "express";
import { created, ok } from "../shared/http/response.js";
import { analysisService } from "./analysis.service.js";
import type {
  comparisonQuerySchema,
  createAnalysesSchema,
  rankingQuerySchema,
  submitAnalysisResultSchema,
  updateEvaluationSchema,
} from "./analysis.validators.js";
import type { z } from "zod";

export const analysisController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await analysisService.list(req.params.id as string);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const body = req.body as z.infer<typeof createAnalysesSchema>;
      const data = await analysisService.createForJob(req.params.id as string, body.resumeIds);
      return created(res, data, "Análises preparadas");
    } catch (error) {
      next(error);
    }
  },

  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await analysisService.getById(req.params.id as string);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async markRunning(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await analysisService.markRunning(req.params.id as string);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async submitResult(req: Request, res: Response, next: NextFunction) {
    try {
      const body = req.body as z.infer<typeof submitAnalysisResultSchema>;
      const data = await analysisService.submitResult(req.params.id as string, body);
      return ok(res, data, "Resultado persistido e pontuação calculada");
    } catch (error) {
      next(error);
    }
  },

  async fail(req: Request, res: Response, next: NextFunction) {
    try {
      const message = typeof req.body?.message === "string" ? req.body.message : "Falha na análise";
      const data = await analysisService.fail(req.params.id as string, message);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await analysisService.cancel(req.params.id as string);
      return ok(res, data, "Análise cancelada");
    } catch (error) {
      next(error);
    }
  },

  async reprocess(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await analysisService.reprocess(req.params.id as string);
      return ok(res, data, "Análise pronta para reprocessamento");
    } catch (error) {
      next(error);
    }
  },

  async updateEvaluation(req: Request, res: Response, next: NextFunction) {
    try {
      const body = req.body as z.infer<typeof updateEvaluationSchema>;
      const data = await analysisService.updateHumanEvaluation(req.params.id as string, body.humanEvaluationStatus);
      return ok(res, data, "Status de avaliação atualizado");
    } catch (error) {
      next(error);
    }
  },

  async ranking(req: Request, res: Response, next: NextFunction) {
    try {
      const query = req.query as unknown as z.infer<typeof rankingQuerySchema>;
      const data = await analysisService.ranking(req.params.id as string, query);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async recalculate(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await analysisService.recalculateJobScores(req.params.id as string);
      return ok(res, data, "Ranking recalculado");
    } catch (error) {
      next(error);
    }
  },

  async comparison(_req: Request, _res: Response, next: NextFunction) {
    next();
  },
};
