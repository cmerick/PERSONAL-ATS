import type { NextFunction, Request, Response } from "express";
import { unlink } from "node:fs/promises";
import { created, ok } from "../shared/http/response.js";
import { jobService } from "./job.service.js";
import type { createJobSchema, jobListQuerySchema, updateJobSchema } from "./job.validators.js";
import type { z } from "zod";

export const jobController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const query = req.query as unknown as z.infer<typeof jobListQuerySchema>;
      const data = await jobService.list(query);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await jobService.getById(req.params.id as string);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const body = req.body as z.infer<typeof createJobSchema>;
      const data = await jobService.create(body);
      return created(res, data, "Vaga criada com sucesso");
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const body = req.body as z.infer<typeof updateJobSchema>;
      const data = await jobService.update(req.params.id as string, body);
      return ok(res, data, "Vaga atualizada com sucesso");
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const { storagePaths } = await jobService.delete(req.params.id as string);
      await Promise.all(
        storagePaths.map(async (filePath) => {
          try {
            await unlink(filePath);
          } catch {
            // arquivo já ausente
          }
        }),
      );
      return ok(res, { id: req.params.id }, "Vaga excluída com sucesso");
    } catch (error) {
      next(error);
    }
  },
};
