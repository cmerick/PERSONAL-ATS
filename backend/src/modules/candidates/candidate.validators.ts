import { z } from "zod";

export const candidateIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const createNoteSchema = z.object({
  content: z.string().trim().min(1).max(5000),
  jobId: z.string().uuid().optional().nullable(),
});
