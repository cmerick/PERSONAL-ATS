import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { Header } from "../../app/layout/Header";
import { JobNav } from "../jobs/jobNav";
import { Badge } from "../../shared/components/Badge";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { EmptyState } from "../../shared/components/EmptyState";
import { Spinner } from "../../shared/components/Spinner";
import { endpoints } from "../../shared/services/api";
import type { Job, Resume, ResumeAnalysis } from "../../shared/types";
import { useAnalysisRunner } from "../../shared/hooks/useAnalysisRunner";
import { useAiAvailability } from "../../shared/hooks/useAiAvailability";
import { aiProviderLabel, useAiProviderId } from "../../shared/lib/ai/aiProviderRegistry";
import { analysisStatusLabels } from "../../shared/lib/labels";
import { cn } from "../../shared/lib/cn";
import { AnalysisRunBoard } from "./AnalysisRunBoard";

function latestAnalysisByResume(analyses: ResumeAnalysis[]) {
  const map = new Map<string, ResumeAnalysis>();
  for (const analysis of analyses) {
    const current = map.get(analysis.resumeId);
    if (!current || new Date(analysis.createdAt) > new Date(current.createdAt)) {
      map.set(analysis.resumeId, analysis);
    }
  }
  return map;
}

function lastError(analysis?: ResumeAnalysis) {
  return analysis?.logs?.filter((item) => item.level === "ERROR").at(-1)?.message;
}

function actionLabel(analysis?: ResumeAnalysis) {
  if (!analysis) return "Analisar";
  if (analysis.status === "FAILED" || analysis.status === "CANCELLED") return "Tentar de novo";
  if (analysis.status === "COMPLETED") return "Analisar de novo";
  if (analysis.status === "PENDING" || analysis.status === "RUNNING") return "Retomar";
  return "Analisar";
}

export function AnalysesPage() {
  const { jobId } = useParams();
  const job = useQuery({ queryKey: ["job", jobId], queryFn: () => endpoints.job(jobId!) as Promise<Job>, enabled: Boolean(jobId) });
  const resumes = useQuery({ queryKey: ["resumes", jobId], queryFn: () => endpoints.resumes(jobId!) as Promise<Resume[]>, enabled: Boolean(jobId) });
  const analyses = useQuery({ queryKey: ["analyses", jobId], queryFn: () => endpoints.analyses(jobId!) as Promise<ResumeAnalysis[]>, enabled: Boolean(jobId) });
  const ai = useAiAvailability();
  const providerId = useAiProviderId();
  const runner = useAnalysisRunner(jobId ?? "");
  const modelLabel = aiProviderLabel(providerId);

  const analyzable = resumes.data?.filter((item) => item.processingStatus === "EXTRACTED") ?? [];
  const latest = latestAnalysisByResume(analyses.data ?? []);
  const batchable = analyzable.filter((resume) => latest.get(resume.id)?.status !== "COMPLETED");
  const blocked =
    runner.isRunning ||
    !job.data ||
    ai.data?.availability === "unavailable" ||
    ai.data?.availability === "unsupported" ||
    ai.data?.translatorReadiness === "unavailable";

  function start(selected: Resume[]) {
    if (!job.data || selected.length === 0) return;
    void runner.start({
      job: job.data,
      requirements: job.data.requirements ?? [],
      resumes: selected,
    });
  }

  return (
    <>
      <Header
        title="Análises"
        subtitle={
          providerId === "ollama"
            ? "O gpt-oss:20b interpreta os currículos no Ollama local. A pontuação é calculada no backend."
            : "O Gemini Nano interpreta os currículos no Chrome. A pontuação é calculada no backend."
        }
      />
      <div className="space-y-6 p-8">
        <JobNav />
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold">{batchable.length} currículo(s) no lote</p>
            <p className="text-sm text-slate-500">{ai.data?.message}</p>
            <p className="mt-1 text-xs text-slate-400">Analise um de cada vez na tabela abaixo, ou rode o lote inteiro.</p>
            {runner.error && !/aborted/i.test(runner.error.message) ? (
              <p className="mt-2 text-sm text-rose-600">{runner.error.message}</p>
            ) : null}
          </div>
          <div className="flex gap-3">
            <Button disabled={blocked || batchable.length === 0} onClick={() => start(batchable)}>
              {runner.isRunning ? "Analisando..." : "Analisar todos"}
            </Button>
            <Button variant="secondary" disabled={!runner.isRunning} onClick={runner.cancel}>
              Cancelar
            </Button>
          </div>
        </Card>

        <AnalysisRunBoard progress={runner.progress} modelLabel={modelLabel} usesTranslator={providerId === "gemini-nano"} />

        {resumes.isLoading || analyses.isLoading ? <Spinner label="Carregando análises..." /> : null}
        {analyzable.length === 0 && !resumes.isLoading ? (
          <EmptyState title="Nenhum currículo analisável" description="Importe PDFs com texto extraível para esta vaga." />
        ) : null}

        {analyzable.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Currículo</th>
                  <th className="px-4 py-3 font-medium">Última análise</th>
                  <th className="px-4 py-3 font-medium">Pontuação</th>
                  <th className="px-4 py-3 font-medium">Detalhe</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {analyzable.map((resume) => {
                  const analysis = latest.get(resume.id);
                  const error = lastError(analysis);
                  const runningThis = runner.progress.resumeId === resume.id;
                  return (
                    <tr key={resume.id} className={cn("border-t border-slate-100", runningThis && "bg-indigo-50/70")}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{resume.originalFileName}</p>
                        <p className="text-xs text-slate-400">{resume.candidate?.name ?? resume.candidate?.email ?? "Candidato a identificar"}</p>
                      </td>
                      <td className="px-4 py-3">
                        {analysis ? (
                          <Badge tone={analysis.status === "COMPLETED" ? "ok" : analysis.status === "FAILED" ? "danger" : "warn"}>
                            {analysisStatusLabels[analysis.status]}
                          </Badge>
                        ) : (
                          <span className="text-slate-400">Ainda não analisado</span>
                        )}
                      </td>
                      <td className="px-4 py-3">{analysis?.score == null ? "—" : analysis.score.toFixed(1)}</td>
                      <td className="max-w-xs px-4 py-3">
                        {error ? <p className="text-xs text-rose-600">{error}</p> : <span className="text-slate-400">—</span>}
                        {analysis ? (
                          <Link className="mt-1 inline-block text-xs font-semibold text-indigo-700" to={`/vagas/${jobId}/candidatos/${analysis.id}`}>
                            Ver resultado
                          </Link>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="secondary"
                          disabled={blocked}
                          onClick={() => start([resume])}
                        >
                          {runningThis ? "Em andamento" : actionLabel(analysis)}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </>
  );
}
