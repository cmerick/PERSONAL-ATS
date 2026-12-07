export const OLLAMA_MODEL = "gpt-oss:20b";

export function ollamaBaseUrl() {
  const configured = import.meta.env.VITE_OLLAMA_URL?.trim().replace(/\/$/, "");
  return configured || "/ollama";
}

export function ollamaModelInstalled(models: Array<{ name?: string; model?: string }>, wanted = OLLAMA_MODEL) {
  return models.some((item) => modelTagMatches(item.name, wanted) || modelTagMatches(item.model, wanted));
}

export function modelTagMatches(value: string | undefined, wanted: string) {
  if (!value) return false;
  return value === wanted || value.startsWith(`${wanted}:`);
}

export function extractJsonText(raw: string) {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced?.[1] ?? trimmed).trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start >= 0 && end > start) return candidate.slice(start, end + 1);
  return candidate;
}

export function pullProgress(event: { completed?: number; total?: number }) {
  if (!event.total || event.completed == null || event.total <= 0) return null;
  return Math.min(1, event.completed / event.total);
}
