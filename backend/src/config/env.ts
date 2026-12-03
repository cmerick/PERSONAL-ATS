import dotenv from "dotenv";
import path from "node:path";
import { z } from "zod";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().positive().default(3001),
  FRONTEND_ORIGIN: z.string().url().default("http://localhost:5173"),
  UPLOAD_DIR: z.string().default("./storage/resumes"),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(10),
  MAX_FILES_PER_UPLOAD: z.coerce.number().int().positive().default(40),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Variáveis de ambiente inválidas:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export const maxFileSizeBytes = env.MAX_FILE_SIZE_MB * 1024 * 1024;
