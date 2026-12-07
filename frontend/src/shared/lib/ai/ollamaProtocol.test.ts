import { describe, expect, it } from "vitest";
import { extractJsonText, ollamaModelInstalled, pullProgress } from "./ollamaProtocol";

describe("protocolo do Ollama", () => {
  it("reconhece a tag gpt-oss:20b e a variante com digest de tag", () => {
    expect(ollamaModelInstalled([{ name: "gpt-oss:20b" }])).toBe(true);
    expect(ollamaModelInstalled([{ model: "gpt-oss:20b:latest" }])).toBe(true);
    expect(ollamaModelInstalled([{ name: "llama3.1:8b" }])).toBe(false);
  });

  it("extrai JSON cercado por markdown", () => {
    expect(extractJsonText('```json\n{"summary":"ok"}\n```')).toBe('{"summary":"ok"}');
  });

  it("calcula o progresso do pull", () => {
    expect(pullProgress({ completed: 25, total: 100 })).toBe(0.25);
    expect(pullProgress({})).toBeNull();
  });
});
