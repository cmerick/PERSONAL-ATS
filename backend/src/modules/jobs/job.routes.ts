import { Router } from "express";
import { validate } from "../shared/middleware/validate.js";
import { jobController } from "./job.controller.js";
import { createJobSchema, idParamSchema, jobListQuerySchema, updateJobSchema } from "./job.validators.js";

export const jobRoutes = Router();

jobRoutes.get("/", validate(jobListQuerySchema, "query"), jobController.list);
jobRoutes.post("/", validate(createJobSchema), jobController.create);
jobRoutes.get("/:id", validate(idParamSchema, "params"), jobController.get);
jobRoutes.put("/:id", validate(idParamSchema, "params"), validate(updateJobSchema), jobController.update);
jobRoutes.delete("/:id", validate(idParamSchema, "params"), jobController.remove);
