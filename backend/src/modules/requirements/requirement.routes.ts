import { Router } from "express";
import multer from "multer";
import { validate } from "../shared/middleware/validate.js";
import { requirementController } from "./requirement.controller.js";
import {
  createRequirementSchema,
  jobIdParamSchema,
  requirementIdParamSchema,
  updateRequirementSchema,
  updateWeightsSchema,
} from "./requirement.validators.js";

const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const allowed =
      file.mimetype === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      file.originalname.toLowerCase().endsWith(".xlsx");
    callback(null, allowed);
  },
});

export const requirementJobRoutes = Router({ mergeParams: true });
export const requirementRoutes = Router();

requirementJobRoutes.get("/", validate(jobIdParamSchema, "params"), requirementController.list);
requirementJobRoutes.post(
  "/",
  validate(jobIdParamSchema, "params"),
  validate(createRequirementSchema),
  requirementController.create,
);
requirementJobRoutes.put(
  "/weights",
  validate(jobIdParamSchema, "params"),
  validate(updateWeightsSchema),
  requirementController.updateWeights,
);
requirementJobRoutes.post(
  "/import",
  validate(jobIdParamSchema, "params"),
  excelUpload.single("file"),
  requirementController.importExcel,
);

requirementRoutes.get("/template", requirementController.template);
requirementRoutes.post("/parse", excelUpload.single("file"), requirementController.parse);
requirementRoutes.put(
  "/:id",
  validate(requirementIdParamSchema, "params"),
  validate(updateRequirementSchema),
  requirementController.update,
);
requirementRoutes.delete("/:id", validate(requirementIdParamSchema, "params"), requirementController.remove);
