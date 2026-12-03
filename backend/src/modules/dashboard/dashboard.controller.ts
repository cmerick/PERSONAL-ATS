import type { NextFunction, Request, Response } from "express";
import { ok } from "../shared/http/response.js";
import { dashboardService } from "./dashboard.service.js";
import { ValidationError } from "../shared/errors/AppError.js";

export const dashboardController = {
  async overview(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await dashboardService.overview();
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async job(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await dashboardService.jobDashboard(req.params.id as string);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async comparison(req: Request, res: Response, next: NextFunction) {
    try {
      const raw = String(req.query.analysisIds ?? "");
      const analysisIds = raw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      if (analysisIds.length < 2) {
        throw new ValidationError("Informe ao menos dois IDs de análise para comparação");
      }
      const data = await dashboardService.comparison(req.params.id as string, analysisIds);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },
};
