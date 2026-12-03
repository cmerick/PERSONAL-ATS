import { Router } from "express";
import { validate } from "../shared/middleware/validate.js";
import { analysisController } from "./analysis.controller.js";
import {
  analysisIdParamSchema,
  createAnalysesSchema,
  jobIdParamSchema,
  rankingQuerySchema,
  submitAnalysisResultSchema,
  updateEvaluationSchema,
} from "./analysis.validators.js";
import { z } from "zod";

const failSchema = z.object({
  message: z.string().min(1).max(1000),
});

export const analysisJobRoutes = Router({ mergeParams: true });
export const rankingJobRoutes = Router({ mergeParams: true });
export const analysisRoutes = Router();

analysisJobRoutes.get("/", validate(jobIdParamSchema, "params"), analysisController.list);
analysisJobRoutes.post(
  "/",
  validate(jobIdParamSchema, "params"),
  validate(createAnalysesSchema),
  analysisController.create,
);
analysisJobRoutes.get(
  "/ranking",
  validate(jobIdParamSchema, "params"),
  validate(rankingQuerySchema, "query"),
  analysisController.ranking,
);
analysisJobRoutes.post("/recalculate", validate(jobIdParamSchema, "params"), analysisController.recalculate);
rankingJobRoutes.get(
  "/",
  validate(jobIdParamSchema, "params"),
  validate(rankingQuerySchema, "query"),
  analysisController.ranking,
);

analysisRoutes.get("/:id", validate(analysisIdParamSchema, "params"), analysisController.get);
analysisRoutes.post("/:id/start", validate(analysisIdParamSchema, "params"), analysisController.markRunning);
analysisRoutes.post(
  "/:id/result",
  validate(analysisIdParamSchema, "params"),
  validate(submitAnalysisResultSchema),
  analysisController.submitResult,
);
analysisRoutes.post(
  "/:id/fail",
  validate(analysisIdParamSchema, "params"),
  validate(failSchema),
  analysisController.fail,
);
analysisRoutes.post("/:id/cancel", validate(analysisIdParamSchema, "params"), analysisController.cancel);
analysisRoutes.post("/:id/reprocess", validate(analysisIdParamSchema, "params"), analysisController.reprocess);
analysisRoutes.put(
  "/:id/evaluation",
  validate(analysisIdParamSchema, "params"),
  validate(updateEvaluationSchema),
  analysisController.updateEvaluation,
);
