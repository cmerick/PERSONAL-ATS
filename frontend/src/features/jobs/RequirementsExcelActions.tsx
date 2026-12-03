import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "../../shared/components/Button";
import { ApiError, endpoints } from "../../shared/services/api";
import type { JobRequirement, RequirementCategory, RequirementKind } from "../../shared/types";

export interface ImportedRequirement {
  name: string;
  description: string;
  category: RequirementCategory;
  kind: RequirementKind;
  weight: number;
}

interface ParseResult {
  requirements: ImportedRequirement[];
  errors: Array<{ row: number; message: string }>;
  importedCount: number;
}

interface ImportResult {
  requirements: JobRequirement[];
  importedCount: number;
  mode: "append" | "replace";
}

export function RequirementsExcelActions({
  jobId,
  persist = false,
  onParsed,
  onImported,
}: {
  jobId?: string;
  persist?: boolean;
  onParsed?: (rows: ImportedRequirement[]) => void;
  onImported?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [replace, setReplace] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errors, setErrors] = useState<Array<{ row: number; message: string }>>([]);

  const download = useMutation({
    mutationFn: () => endpoints.downloadRequirementsTemplate(),
  });

  const importFile = useMutation({
    mutationFn: async (file: File) => {
      if (persist && jobId) {
        return endpoints.importRequirementsExcel(jobId, file, replace ? "replace" : "append") as Promise<ImportResult>;
      }
      return endpoints.parseRequirementsExcel(file) as Promise<ParseResult>;
    },
    onSuccess: (data) => {
      if ("errors" in data && data.errors.length > 0) {
        setErrors(data.errors);
        setFeedback(`A planilha tem ${data.errors.length} linha(s) inválida(s). Corrija e importe de novo.`);
        if (data.requirements.length && onParsed) {
          onParsed(data.requirements);
        }
        return;
      }
      setErrors([]);
      if (onParsed && "requirements" in data) {
        onParsed(data.requirements as ImportedRequirement[]);
      }
      onImported?.();
      const count = "importedCount" in data ? data.importedCount : 0;
      setFeedback(
        persist
          ? `${count} requisito(s) ${replace ? "substituídos" : "importados"} com sucesso.`
          : `${count} requisito(s) carregados da planilha.`,
      );
    },
    onError: (error) => {
      const details = error instanceof ApiError && Array.isArray(error.details) ? error.details : [];
      setErrors(details as Array<{ row: number; message: string }>);
      setFeedback(error instanceof Error ? error.message : "Falha ao importar a planilha");
    },
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" onClick={() => download.mutate()} disabled={download.isPending}>
          Baixar Excel de exemplo
        </Button>
        <Button type="button" variant="secondary" onClick={() => inputRef.current?.click()} disabled={importFile.isPending}>
          Importar Excel
        </Button>
        {persist ? (
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={replace} onChange={(event) => setReplace(event.target.checked)} />
            Substituir requisitos atuais
          </label>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              importFile.mutate(file);
            }
            event.target.value = "";
          }}
        />
      </div>
      <p className="text-xs text-slate-500">
        Colunas: nome, descricao, categoria, tipo e peso. O modelo já vem com exemplos e listas de valores válidos.
      </p>
      {feedback ? <p className="text-sm text-indigo-700">{feedback}</p> : null}
      {errors.length > 0 ? (
        <ul className="list-disc pl-5 text-sm text-rose-600">
          {errors.slice(0, 8).map((item) => (
            <li key={`${item.row}-${item.message}`}>
              Linha {item.row}: {item.message}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
