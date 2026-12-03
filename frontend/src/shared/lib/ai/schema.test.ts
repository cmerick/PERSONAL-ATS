import { describe, expect, it } from "vitest";
import { analysisResponseJsonSchema, analysisResultSchema } from "./schema";

describe("contrato da IA", () => {
  it("gera JSON Schema para a Prompt API", () => {
    const schema = analysisResponseJsonSchema(["R1"]);
    expect(schema.type).toBe("object");
    expect(schema).not.toHaveProperty("$schema");
  });

  it("rejeita payload incompleto", () => {
    const result = analysisResultSchema.safeParse({ summary: "teste" });
    expect(result.success).toBe(false);
  });
});
