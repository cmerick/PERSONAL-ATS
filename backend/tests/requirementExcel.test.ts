import { describe, expect, it } from "vitest";
import {
  EXAMPLE_REQUIREMENTS,
  assertParseSucceeded,
  buildRequirementsWorkbook,
  parseRequirementsWorkbook,
  workbookToBuffer,
} from "../src/modules/requirements/requirementExcel.js";

describe("planilha de requisitos", () => {
  it("gera e lê o modelo com todos os campos", async () => {
    const workbook = await buildRequirementsWorkbook();
    const buffer = Buffer.from(await workbookToBuffer(workbook));
    const parsed = await parseRequirementsWorkbook(buffer);

    expect(parsed.errors).toEqual([]);
    expect(parsed.requirements).toHaveLength(EXAMPLE_REQUIREMENTS.length);
    expect(parsed.requirements[0]).toMatchObject({
      name: "React",
      category: "FRAMEWORK",
      kind: "MANDATORY",
      weight: 18,
    });
    expect(parsed.requirements.some((item) => item.category === "BEHAVIORAL")).toBe(true);
  });

  it("aceita códigos internos além dos rótulos em português", async () => {
    const workbook = await buildRequirementsWorkbook([
      {
        name: "Java",
        description: "Experiência profissional com Java em APIs.",
        category: "PROGRAMMING_LANGUAGE",
        kind: "MANDATORY",
        weight: 20,
      },
    ]);
    const sheet = workbook.getWorksheet("requisitos");
    sheet?.addRow({
      name: "Scrum",
      description: "Atuação em time ágil com evidências de cerimônias e entrega contínua.",
      category: "BEHAVIORAL",
      kind: "DESIRABLE",
      weight: 5,
    });

    const buffer = Buffer.from(await workbookToBuffer(workbook));
    const parsed = await parseRequirementsWorkbook(buffer);
    const requirements = assertParseSucceeded(parsed);
    expect(requirements.map((item) => item.name)).toEqual(["Java", "Scrum"]);
  });
});
