import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { MulterError } from "multer";
import { AppError } from "../errors/AppError.js";

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code,
      details: error.details,
    });
  }

  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Dados inválidos",
      code: "VALIDATION_ERROR",
      details: error.flatten(),
    });
  }

  if (error instanceof MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Arquivo excede o tamanho máximo permitido"
        : error.code === "LIMIT_FILE_COUNT"
          ? "Quantidade de arquivos excede o limite"
          : "Falha no envio do arquivo";

    return res.status(400).json({
      success: false,
      message,
      code: error.code,
    });
  }

  console.error("[unhandled-error]", error instanceof Error ? error.message : "erro desconhecido");

  return res.status(500).json({
    success: false,
    message: "Erro interno do servidor",
    code: "INTERNAL_ERROR",
  });
}
