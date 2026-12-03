import { Router } from "express";
import { validate } from "../shared/middleware/validate.js";
import { idParamSchema } from "../jobs/job.validators.js";
import { dashboardController } from "./dashboard.controller.js";

export const dashboardRoutes = Router();
export const dashboardJobRoutes = Router({ mergeParams: true });
export const comparisonJobRoutes = Router({ mergeParams: true });

dashboardRoutes.get("/overview", dashboardController.overview);
dashboardJobRoutes.get("/", validate(idParamSchema, "params"), dashboardController.job);
comparisonJobRoutes.get("/", validate(idParamSchema, "params"), dashboardController.comparison);
