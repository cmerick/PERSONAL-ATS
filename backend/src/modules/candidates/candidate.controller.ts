import type { NextFunction, Request, Response } from "express";
import { created, ok } from "../shared/http/response.js";
import { candidateService } from "./candidate.service.js";
import type { createNoteSchema } from "./candidate.validators.js";
import type { z } from "zod";

export const candidateController = {
  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await candidateService.getById(req.params.id as string);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async addNote(req: Request, res: Response, next: NextFunction) {
    try {
      const body = req.body as z.infer<typeof createNoteSchema>;
      const data = await candidateService.addNote(req.params.id as string, body.content, body.jobId);
      return created(res, data, "Observação registrada");
    } catch (error) {
      next(error);
    }
  },

  async listNotes(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await candidateService.listNotes(req.params.id as string);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },
};
