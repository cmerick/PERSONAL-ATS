export function getLanguageModel(): typeof LanguageModel | null {
  if (typeof globalThis === "undefined") {
    return null;
  }

  const candidate = (globalThis as typeof globalThis & { LanguageModel?: typeof LanguageModel }).LanguageModel;
  return candidate ?? null;
}

export const chromeSessionOptions = {
  expectedInputs: [{ type: "text" as const, languages: ["en"] }],
  expectedOutputs: [{ type: "text" as const, languages: ["en"] }],
};
