import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { useCallback, useState } from "react";
import { Header } from "../../app/layout/Header";
import { JobNav } from "../jobs/jobNav";
import { Badge } from "../../shared/components/Badge";
import { Card } from "../../shared/components/Card";
import { EmptyState } from "../../shared/components/EmptyState";
import { Spinner } from "../../shared/components/Spinner";
import { api, endpoints } from "../../shared/services/api";
import type { Resume } from "../../shared/types";
import { processingStatusLabels } from "../../shared/lib/labels";

function toneFor(status: Resume["processingStatus"]) {
  if (status === "EXTRACTED") return "ok" as const;
  if (status === "NEEDS_OCR" || status === "NO_TEXT") return "warn" as const;
  if (status === "FAILED" || status === "DUPLICATE") return "danger" as const;
  return "neutral" as const;
}

export function ResumesPage() {
  const { jobId } = useParams();
  const queryClient = useQueryClient();
  const [dragOver, setDragOver] = useState(false);
  const query = useQuery({
    queryKey: ["resumes", jobId],
    queryFn: () => endpoints.resumes(jobId!) as Promise<Resume[]>,
    enabled: Boolean(jobId),
  });

  const upload = useMutation({
    mutationFn: (files: File[]) => endpoints.uploadResumes(jobId!, files),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["resumes", jobId] }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => endpoints.deleteResume(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["resumes", jobId] }),
  });

  const onFiles = useCallback(
    (fileList: FileList | File[]) => {
      const files = [...fileList].filter((file) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"));
      if (files.length) {
        upload.mutate(files);
      }
    },
    [upload],
  );

  return (
    <>
      <Header title="Currículos" subtitle="Importe PDFs, extraia o texto e identifique documentos digitalizados" />
      <div className="space-y-6 p-8">
        <JobNav />
        <Card>
          <label
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center ${
              dragOver ? "border-indigo-500 bg-indigo-50" : "border-slate-300 bg-slate-50"
            }`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragOver(false);
              onFiles(event.dataTransfer.files);
            }}
          >
            <p className="font-semibold">Arraste PDFs aqui ou clique para selecionar</p>
            <p className="mt-1 text-sm text-slate-500">Múltiplos arquivos, até 10 MB cada. Apenas PDF.</p>
            <input
              type="file"
              accept="application/pdf"
              multiple
              className="hidden"
              onChange={(event) => event.target.files && onFiles(event.target.files)}
            />
          </label>
          {upload.isPending ? <p className="mt-3 text-sm text-slate-500">Enviando e extraindo texto...</p> : null}
          {upload.error ? <p className="mt-3 text-sm text-rose-600">{upload.error.message}</p> : null}
        </Card>

        {query.isLoading ? <Spinner label="Carregando currículos..." /> : null}
        {query.data?.length === 0 ? (
          <EmptyState title="Nenhum currículo importado" description="Envie um ou mais PDFs para esta vaga." />
        ) : null}
        {query.data && query.data.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Arquivo</th>
                  <th className="px-4 py-3 font-medium">Candidato</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Texto</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {query.data.map((resume) => (
                  <tr key={resume.id} className="border-t border-slate-100">
                    <td className="px-4 py-3">
                      <a className="font-medium text-indigo-700 hover:underline" href={api.fileUrl(resume.id)} target="_blank" rel="noreferrer">
                        {resume.originalFileName}
                      </a>
                      <p className="text-xs text-slate-400">{(resume.fileSizeBytes / 1024).toFixed(0)} KB</p>
                    </td>
                    <td className="px-4 py-3">{resume.candidate?.name ?? resume.candidate?.email ?? "A identificar"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={toneFor(resume.processingStatus)}>{processingStatusLabels[resume.processingStatus]}</Badge>
                      {resume.processingError ? <p className="mt-1 text-xs text-amber-700">{resume.processingError}</p> : null}
                    </td>
                    <td className="px-4 py-3">{resume.extractedTextLength.toLocaleString("pt-BR")} caracteres</td>
                    <td className="px-4 py-3 text-right">
                      <button className="text-rose-600" onClick={() => remove.mutate(resume.id)}>
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </>
  );
}
