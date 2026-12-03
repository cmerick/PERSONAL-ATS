import { Router } from "express";
import multer from "multer";
import { env, maxFileSizeBytes } from "../../config/env.js";
import { validate } from "../shared/middleware/validate.js";
import { resumeController } from "./resume.controller.js";
import { jobIdParamSchema, resumeIdParamSchema } from "./resume.validators.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxFileSizeBytes,
    files: env.MAX_FILES_PER_UPLOAD,
  },
});

export const resumeJobRoutes = Router({ mergeParams: true });
export const resumeRoutes = Router();

resumeJobRoutes.get("/", validate(jobIdParamSchema, "params"), resumeController.list);
resumeJobRoutes.post(
  "/",
  validate(jobIdParamSchema, "params"),
  upload.array("files", env.MAX_FILES_PER_UPLOAD),
  resumeController.importMany,
);

resumeRoutes.get("/:id", validate(resumeIdParamSchema, "params"), resumeController.get);
resumeRoutes.get("/:id/text", validate(resumeIdParamSchema, "params"), resumeController.getText);
resumeRoutes.get("/:id/file", validate(resumeIdParamSchema, "params"), resumeController.file);
resumeRoutes.delete("/:id", validate(resumeIdParamSchema, "params"), resumeController.remove);
