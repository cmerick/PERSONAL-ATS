import ExcelJS from "exceljs";
import { requirementInputSchema } from "../jobs/job.validators.js";
import type { RequirementCategory, RequirementKind } from "@prisma/client";
import { ValidationError } from "../shared/errors/AppError.js";

export interface ParsedRequirement {
  name: string;
  description: string;
  category: RequirementCategory;
  kind: RequirementKind;
  weight: number;
}

export interface ExcelRowError {
  row: number;
  message: string;
}

export interface ParseExcelResult {
  requirements: ParsedRequirement[];
  errors: ExcelRowError[];
}

const CATEGORY_ALIASES: Record<string, RequirementCategory> = {
  programming_language: "PROGRAMMING_LANGUAGE",
  programacao: "PROGRAMMING_LANGUAGE",
  "linguagens de programacao": "PROGRAMMING_LANGUAGE",
  "linguagem de programacao": "PROGRAMMING_LANGUAGE",
  linguagens: "PROGRAMMING_LANGUAGE",
  framework: "FRAMEWORK",
  frameworks: "FRAMEWORK",
  "frameworks e bibliotecas": "FRAMEWORK",
  bibliotecas: "FRAMEWORK",
  database: "DATABASE",
  databases: "DATABASE",
  "bancos de dados": "DATABASE",
  "banco de dados": "DATABASE",
  architecture: "ARCHITECTURE",
  arquitetura: "ARCHITECTURE",
  "arquitetura e engenharia": "ARCHITECTURE",
  "arquitetura e engenharia de software": "ARCHITECTURE",
  infrastructure_cloud: "INFRASTRUCTURE_CLOUD",
  "infraestrutura e cloud": "INFRASTRUCTURE_CLOUD",
  infraestrutura: "INFRASTRUCTURE_CLOUD",
  cloud: "INFRASTRUCTURE_CLOUD",
  devops_tools: "DEVOPS_TOOLS",
  "ferramentas e devops": "DEVOPS_TOOLS",
  devops: "DEVOPS_TOOLS",
  ferramentas: "DEVOPS_TOOLS",
  professional_experience: "PROFESSIONAL_EXPERIENCE",
  "experiencia profissional": "PROFESSIONAL_EXPERIENCE",
  experiencia: "PROFESSIONAL_EXPERIENCE",
  education: "EDUCATION",
  "formacao academica": "EDUCATION",
  formacao: "EDUCATION",
  language: "LANGUAGE",
  idiomas: "LANGUAGE",
  idioma: "LANGUAGE",
  behavioral: "BEHAVIORAL",
  "competencias comportamentais": "BEHAVIORAL",
  comportamental: "BEHAVIORAL",
  comportamentais: "BEHAVIORAL",
};

const KIND_ALIASES: Record<string, RequirementKind> = {
  mandatory: "MANDATORY",
  obrigatorio: "MANDATORY",
  obrigatoria: "MANDATORY",
  desirable: "DESIRABLE",
  desejavel: "DESIRABLE",
};

const HEADER_ALIASES: Record<string, keyof ParsedRequirement> = {
  nome: "name",
  name: "name",
  requisito: "name",
  descricao: "description",
  description: "description",
  categoria: "category",
  category: "category",
  tipo: "kind",
  kind: "kind",
  obrigatoriedade: "kind",
  peso: "weight",
  weight: "weight",
};

export const EXAMPLE_REQUIREMENTS: ParsedRequirement[] = [
  {
    name: "React",
    description: "Experiência profissional com React em aplicações web corporativas, incluindo hooks, roteamento e consumo de APIs.",
    category: "FRAMEWORK",
    kind: "MANDATORY",
    weight: 18,
  },
  {
    name: "TypeScript",
    description: "Uso de TypeScript em produção, com tipagem de APIs, componentes e regras de negócio.",
    category: "PROGRAMMING_LANGUAGE",
    kind: "MANDATORY",
    weight: 14,
  },
  {
    name: "Node.js",
    description: "Desenvolvimento de APIs e serviços em Node.js, preferencialmente com Express ou equivalente.",
    category: "FRAMEWORK",
    kind: "MANDATORY",
    weight: 14,
  },
  {
    name: "PostgreSQL",
    description: "Modelagem relacional, consultas, índices e uso de PostgreSQL em aplicações reais.",
    category: "DATABASE",
    kind: "MANDATORY",
    weight: 10,
  },
  {
    name: "Arquitetura de APIs REST",
    description: "Desenho de APIs, versionamento, autenticação e organização modular de backend.",
    category: "ARCHITECTURE",
    kind: "MANDATORY",
    weight: 10,
  },
  {
    name: "AWS",
    description: "Uso de serviços cloud (S3, EC2, RDS, Lambda ou equivalentes) em projetos profissionais.",
    category: "INFRASTRUCTURE_CLOUD",
    kind: "DESIRABLE",
    weight: 8,
  },
  {
    name: "Docker e CI/CD",
    description: "Containerização, pipelines de build/test/deploy e ferramentas de DevOps.",
    category: "DEVOPS_TOOLS",
    kind: "DESIRABLE",
    weight: 7,
  },
  {
    name: "Sistemas corporativos",
    description: "Experiência prévia em produtos internos ou sistemas de gestão com múltiplos usuários.",
    category: "PROFESSIONAL_EXPERIENCE",
    kind: "MANDATORY",
    weight: 8,
  },
  {
    name: "Graduação em TI",
    description: "Curso superior em Ciência da Computação, Sistemas de Informação, Engenharia de Software ou área correlata.",
    category: "EDUCATION",
    kind: "DESIRABLE",
    weight: 4,
  },
  {
    name: "Inglês intermediário",
    description: "Leitura de documentação técnica e comunicação escrita em inglês.",
    category: "LANGUAGE",
    kind: "DESIRABLE",
    weight: 4,
  },
  {
    name: "Comunicação com stakeholders",
    description: "Evidências concretas de alinhamento com áreas de negócio, produto ou clientes. Não presumir só pela palavra comunicação.",
    category: "BEHAVIORAL",
    kind: "DESIRABLE",
    weight: 3,
  },
];

const CATEGORY_LABELS: Record<RequirementCategory, string> = {
  PROGRAMMING_LANGUAGE: "Linguagens de programação",
  FRAMEWORK: "Frameworks e bibliotecas",
  DATABASE: "Bancos de dados",
  ARCHITECTURE: "Arquitetura e engenharia",
  INFRASTRUCTURE_CLOUD: "Infraestrutura e Cloud",
  DEVOPS_TOOLS: "Ferramentas e DevOps",
  PROFESSIONAL_EXPERIENCE: "Experiência profissional",
  EDUCATION: "Formação acadêmica",
  LANGUAGE: "Idiomas",
  BEHAVIORAL: "Competências comportamentais",
};

const KIND_LABELS: Record<RequirementKind, string> = {
  MANDATORY: "Obrigatório",
  DESIRABLE: "Desejável",
};

function normalizeToken(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cellText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value).trim();
  }
  if (typeof value === "object" && "text" in value && typeof value.text === "string") {
    return value.text.trim();
  }
  if (typeof value === "object" && "richText" in value && Array.isArray(value.richText)) {
    return value.richText.map((part) => part.text).join("").trim();
  }
  return String(value).trim();
}

function resolveCategory(raw: string): RequirementCategory | null {
  const token = normalizeToken(raw);
  const compact = token.replace(/\s+/g, "_").toUpperCase();
  if (compact in CATEGORY_LABELS) {
    return compact as RequirementCategory;
  }
  return CATEGORY_ALIASES[token] ?? CATEGORY_ALIASES[token.replace(/\s+/g, "_")] ?? null;
}

function resolveKind(raw: string): RequirementKind | null {
  const token = normalizeToken(raw);
  const compact = token.replace(/\s+/g, "_").toUpperCase();
  if (compact === "MANDATORY" || compact === "DESIRABLE") {
    return compact;
  }
  return KIND_ALIASES[token] ?? null;
}

function mapHeaders(row: ExcelJS.Row): Partial<Record<keyof ParsedRequirement, number>> {
  const map: Partial<Record<keyof ParsedRequirement, number>> = {};
  row.eachCell((cell, colNumber) => {
    const key = HEADER_ALIASES[normalizeToken(cellText(cell.value))];
    if (key) {
      map[key] = colNumber;
    }
  });
  return map;
}

export async function buildRequirementsWorkbook(requirements: ParsedRequirement[] = EXAMPLE_REQUIREMENTS) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "ATS Pessoal";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("requisitos", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { header: "nome", key: "name", width: 28 },
    { header: "descricao", key: "description", width: 80 },
    { header: "categoria", key: "category", width: 32 },
    { header: "tipo", key: "kind", width: 16 },
    { header: "peso", key: "weight", width: 10 },
  ];

  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF4F46E5" },
  };

  for (const item of requirements) {
    sheet.addRow({
      name: item.name,
      description: item.description,
      category: CATEGORY_LABELS[item.category],
      kind: KIND_LABELS[item.kind],
      weight: item.weight,
    });
  }

  const lastRow = Math.max(sheet.rowCount + 20, 30);
  for (let rowNumber = 2; rowNumber <= lastRow; rowNumber += 1) {
    sheet.getCell(`C${rowNumber}`).dataValidation = {
      type: "list",
      allowBlank: false,
      formulae: [`"${Object.values(CATEGORY_LABELS).join(",")}"`],
      showErrorMessage: true,
      errorTitle: "Categoria inválida",
      error: "Escolha uma categoria da lista.",
    };
    sheet.getCell(`D${rowNumber}`).dataValidation = {
      type: "list",
      allowBlank: false,
      formulae: [`"${Object.values(KIND_LABELS).join(",")}"`],
      showErrorMessage: true,
      errorTitle: "Tipo inválido",
      error: "Use Obrigatório ou Desejável.",
    };
  }

  const legend = workbook.addWorksheet("legendas");
  legend.columns = [
    { header: "campo", width: 18 },
    { header: "valores aceitos", width: 90 },
  ];
  legend.getRow(1).font = { bold: true };
  legend.addRow(["nome", "Obrigatório. Nome curto do requisito, até 120 caracteres."]);
  legend.addRow(["descricao", "Obrigatório. Detalhe o que será buscado no currículo, até 2000 caracteres."]);
  legend.addRow(["categoria", Object.values(CATEGORY_LABELS).join(" | ")]);
  legend.addRow(["tipo", "Obrigatório | Desejável"]);
  legend.addRow(["peso", "Número de 0 a 100. A soma é normalizada automaticamente para 100%."]);
  legend.addRow(["", "Também são aceitos os códigos internos, por exemplo FRAMEWORK e MANDATORY."]);

  return workbook;
}

export async function workbookToBuffer(workbook: ExcelJS.Workbook) {
  return workbook.xlsx.writeBuffer() as Promise<ExcelJS.Buffer>;
}

export async function parseRequirementsWorkbook(buffer: Buffer): Promise<ParseExcelResult> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
  const sheet = workbook.getWorksheet("requisitos") ?? workbook.worksheets[0];
  if (!sheet) {
    throw new ValidationError("A planilha não contém nenhuma aba.");
  }

  const headerRow = sheet.getRow(1);
  const columns = mapHeaders(headerRow);
  const required: Array<keyof ParsedRequirement> = ["name", "description", "category", "kind", "weight"];
  const missing = required.filter((key) => !columns[key]);
  if (missing.length > 0) {
    throw new ValidationError(
      `Cabeçalhos obrigatórios ausentes: ${missing.join(", ")}. Use o modelo Excel da aplicação.`,
    );
  }

  const requirements: ParsedRequirement[] = [];
  const errors: ExcelRowError[] = [];

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const name = cellText(row.getCell(columns.name!).value);
    const description = cellText(row.getCell(columns.description!).value);
    const categoryRaw = cellText(row.getCell(columns.category!).value);
    const kindRaw = cellText(row.getCell(columns.kind!).value);
    const weightRaw = cellText(row.getCell(columns.weight!).value);

    if (![name, description, categoryRaw, kindRaw, weightRaw].some((value) => value.length > 0)) {
      return;
    }

    const category = resolveCategory(categoryRaw);
    const kind = resolveKind(kindRaw);
    const weight = Number(String(weightRaw).replace(",", "."));

    if (!category) {
      errors.push({ row: rowNumber, message: `Categoria inválida: "${categoryRaw}"` });
      return;
    }
    if (!kind) {
      errors.push({ row: rowNumber, message: `Tipo inválido: "${kindRaw}"` });
      return;
    }

    const parsed = requirementInputSchema.safeParse({
      name,
      description,
      category,
      kind,
      weight,
    });

    if (!parsed.success) {
      errors.push({
        row: rowNumber,
        message: parsed.error.issues.map((issue) => issue.message).join("; "),
      });
      return;
    }

    requirements.push(parsed.data);
  });

  return { requirements, errors };
}

export function assertParseSucceeded(result: ParseExcelResult) {
  if (result.errors.length > 0) {
    throw new ValidationError("Há linhas inválidas na planilha.", result.errors);
  }
  if (result.requirements.length === 0) {
    throw new ValidationError("A planilha não contém requisitos preenchidos.");
  }
  return result.requirements;
}
