import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRequirementsWorkbook, workbookToBuffer } from "../src/modules/requirements/requirementExcel.js";

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const outputDir = path.join(root, "docs", "templates");
  await mkdir(outputDir, { recursive: true });

  const workbook = await buildRequirementsWorkbook();
  const buffer = Buffer.from(await workbookToBuffer(workbook));
  const output = path.join(outputDir, "requisitos-exemplo.xlsx");
  await writeFile(output, buffer);
  console.log(`Wrote ${output} (${buffer.length} bytes)`);
}

void main();
