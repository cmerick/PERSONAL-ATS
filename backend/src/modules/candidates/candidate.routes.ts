import { Router } from "express";
import { validate } from "../shared/middleware/validate.js";
import { candidateController } from "./candidate.controller.js";
import { candidateIdParamSchema, createNoteSchema } from "./candidate.validators.js";

export const candidateRoutes = Router();

candidateRoutes.get("/:id", validate(candidateIdParamSchema, "params"), candidateController.get);
candidateRoutes.get("/:id/notes", validate(candidateIdParamSchema, "params"), candidateController.listNotes);
candidateRoutes.post(
  "/:id/notes",
  validate(candidateIdParamSchema, "params"),
  validate(createNoteSchema),
  candidateController.addNote,
);
