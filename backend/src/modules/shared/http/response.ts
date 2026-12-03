import type { Response } from "express";

export function ok<T>(res: Response, data: T, message = "Operação realizada com sucesso") {
  return res.status(200).json({ success: true, message, data });
}

export function created<T>(res: Response, data: T, message = "Recurso criado com sucesso") {
  return res.status(201).json({ success: true, message, data });
}

export function noContent(res: Response) {
  return res.status(204).send();
}
