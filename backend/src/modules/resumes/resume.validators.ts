import { z } from "zod";

export const resumeIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const jobIdParamSchema = z.object({
  id: z.string().uuid(),
});
