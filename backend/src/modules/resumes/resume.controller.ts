import type { NextFunction, Request, Response } from "express";
import { created, ok } from "../shared/http/response.js";
import { resumeService } from "./resume.service.js";
import { env } from "../../config/env.js";

export const resumeController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await resumeService.list(req.params.id as string);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async importMany(req: Request, res: Response, next: NextFunction) {
    try {
      const files = (req.files as Express.Multer.File[] | undefined) ?? [];
      const data = await resumeService.importMany(req.params.id as string, files);
      return created(res, data, "Importação concluída");
    } catch (error) {
      next(error);
    }
  },

  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await resumeService.getById(req.params.id as string);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async getText(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await resumeService.getExtractedText(req.params.id as string);
      return ok(res, data);
    } catch (error) {
      next(error);
    }
  },

  async file(req: Request, res: Response, next: NextFunction) {
    try {
      const resume = await resumeService.getFile(req.params.id as string);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(resume.originalFileName)}"`);
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.sendFile(resume.storagePath, { maxAge: 0, root: undefined });
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await resumeService.remove(req.params.id as string);
      return ok(res, data, "Currículo excluído");
    } catch (error) {
      next(error);
    }
  },

  limits() {
    return {
      maxFileSizeMb: env.MAX_FILE_SIZE_MB,
      maxFilesPerUpload: env.MAX_FILES_PER_UPLOAD,
    };
  },
};
