import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { jobRoutes } from "./modules/jobs/job.routes.js";
import { requirementJobRoutes, requirementRoutes } from "./modules/requirements/requirement.routes.js";
import { resumeJobRoutes, resumeRoutes } from "./modules/resumes/resume.routes.js";
import { analysisJobRoutes, analysisRoutes, rankingJobRoutes } from "./modules/analyses/analysis.routes.js";
import { candidateRoutes } from "./modules/candidates/candidate.routes.js";
import { comparisonJobRoutes, dashboardJobRoutes, dashboardRoutes } from "./modules/dashboard/dashboard.routes.js";
import { errorHandler } from "./modules/shared/middleware/errorHandler.js";
import { notFound } from "./modules/shared/middleware/notFound.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    cors({
      origin: env.FRONTEND_ORIGIN,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Accept"],
    }),
  );
  app.use(express.json({ limit: "5mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      success: true,
      data: {
        status: "ok",
        service: "ats-backend",
      },
    });
  });

  app.use("/api/jobs", jobRoutes);
  app.use("/api/jobs/:id/requirements", requirementJobRoutes);
  app.use("/api/jobs/:id/resumes", resumeJobRoutes);
  app.use("/api/jobs/:id/analyses", analysisJobRoutes);
  app.use("/api/jobs/:id/dashboard", dashboardJobRoutes);
  app.use("/api/jobs/:id/comparison", comparisonJobRoutes);
  app.use("/api/jobs/:id/ranking", rankingJobRoutes);
  app.use("/api/requirements", requirementRoutes);
  app.use("/api/resumes", resumeRoutes);
  app.use("/api/analyses", analysisRoutes);
  app.use("/api/candidates", candidateRoutes);
  app.use("/api/dashboard", dashboardRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
