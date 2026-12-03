import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { useState } from "react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { Header } from "../../app/layout/Header";
import { JobNav } from "../jobs/jobNav";
import { Badge } from "../../shared/components/Badge";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { ScoreBar } from "../../shared/components/ScoreBar";
import { Spinner } from "../../shared/components/Spinner";
import { api, endpoints } from "../../shared/services/api";
import type { HumanEvaluationStatus, ResumeAnalysis } from "../../shared/types";
import {
  categoryLabels,
  humanEvaluationLabels,
  matchStatusLabels,
  requirementKindLabels,
  seniorityLabels,
} from "../../shared/lib/labels";

export function CandidateDetailPage() {
  const { jobId, analysisId } = useParams();
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const query = useQuery({
    queryKey: ["analysis", analysisId],
    queryFn: () => endpoints.analysis(analysisId!) as Promise<ResumeAnalysis>,
    enabled: Boolean(analysisId),
  });
  const notes = useQuery({
    queryKey: ["notes", query.data?.candidateId],
    queryFn: () => endpoints.candidateNotes(query.data!.candidateId!) as Promise<Array<{ id: string; content: string; createdAt: string }>>,
    enabled: Boolean(query.data?.candidateId),
  });

  const evaluation = useMutation({
    mutationFn: (humanEvaluationStatus: HumanEvaluationStatus) => endpoints.updateEvaluation(analysisId!, humanEvaluationStatus),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["analysis", analysisId] }),
  });
  const addNote = useMutation({
    mutationFn: () => endpoints.addNote(query.data!.candidateId!, note, jobId),
    onSuccess: () => {
      setNote("");
      void queryClient.invalidateQueries({ queryKey: ["notes", query.data?.candidateId] });
    },
  });

  const analysis = query.data;
  const radar =
    analysis?.evaluations?.reduce<Array<{ category: string; value: number }>>((acc, item) => {
      const category = item.requirement ? categoryLabels[item.requirement.category] : "Outros";
      const factor = item.status === "MATCH" ? 100 : item.status === "PARTIAL_MATCH" ? 50 : 0;
      const current = acc.find((entry) => entry.category === category);
      if (current) {
        current.value = (current.value + factor) / 2;
      } else {
        acc.push({ category, value: factor });
      }
      return acc;
    }, []) ?? [];

  return (
    <>
      <Header title={analysis?.candidate?.name ?? "Candidato"} subtitle={analysis?.candidate?.professionalTitle ?? "Detalhamento da análise"} />
      <div className="space-y-6 p-8">
        <JobNav />
        {query.isLoading ? <Spinner label="Carregando candidato..." /> : null}
        {analysis ? (
          <>
            <div className="grid gap-4 xl:grid-cols-3">
              <Card className="xl:col-span-2">
                <h3 className="mb-2 font-semibold">Resumo profissional</h3>
                <p className="text-sm leading-6 text-slate-600">{analysis.summary}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-sm text-slate-500">
                  <span>{analysis.candidate?.email ?? "e-mail n/d"}</span>
                  <span>{analysis.candidate?.phone ?? "telefone n/d"}</span>
                  <span>
                    {analysis.candidate?.city ?? ""} {analysis.candidate?.state ?? ""}
                  </span>
                </div>
              </Card>
              <Card>
                <h3 className="mb-3 font-semibold">Pontuação de aderência</h3>
                <ScoreBar score={analysis.score ?? 0} />
                <p className="mt-3 text-sm">
                  Senioridade estimada: {analysis.estimatedSeniority ? seniorityLabels[analysis.estimatedSeniority] : "não identificada"}
                </p>
                <p className="text-sm">Experiência: {analysis.estimatedYears ?? "n/d"} anos</p>
                <label className="mt-4 block text-sm font-medium">
                  Status da avaliação humana
                  <select
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                    value={analysis.humanEvaluationStatus}
                    onChange={(event) => evaluation.mutate(event.target.value as HumanEvaluationStatus)}
                  >
                    {Object.entries(humanEvaluationLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="mt-2 text-xs text-slate-400">A alteração manual não modifica a pontuação calculada.</p>
              </Card>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <Card className="h-80">
                <h3 className="mb-3 font-semibold">Aderência por categoria</h3>
                <ResponsiveContainer>
                  <RadarChart data={radar}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="category" />
                    <Radar dataKey="value" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.25} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </Card>
              <Card>
                <h3 className="mb-3 font-semibold">Documento original</h3>
                {analysis.resume ? (
                  <a className="text-indigo-700 hover:underline" href={api.fileUrl(analysis.resume.id)} target="_blank" rel="noreferrer">
                    Abrir {analysis.resume.originalFileName}
                  </a>
                ) : (
                  <p className="text-sm text-slate-500">Arquivo indisponível</p>
                )}
                <h3 className="mt-6 mb-2 font-semibold">Pontos positivos</h3>
                <ul className="list-disc pl-5 text-sm text-slate-600">
                  {(analysis.strengths ?? []).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <h3 className="mt-6 mb-2 font-semibold">Pontos de atenção</h3>
                <ul className="list-disc pl-5 text-sm text-slate-600">
                  {(analysis.attentionPoints ?? []).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Card>
            </div>

            <Card>
              <h3 className="mb-3 font-semibold">Comparação com os requisitos</h3>
              <div className="space-y-3">
                {analysis.evaluations?.map((item) => (
                  <div key={item.id} className="rounded-xl border border-slate-100 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{item.requirement?.name ?? item.requirementId}</p>
                      <Badge tone={item.requirement?.kind === "MANDATORY" ? "danger" : "info"}>
                        {item.requirement ? requirementKindLabels[item.requirement.kind] : ""}
                      </Badge>
                      <Badge
                        tone={item.status === "MATCH" ? "ok" : item.status === "PARTIAL_MATCH" ? "warn" : item.status === "NOT_EVALUABLE" ? "neutral" : "danger"}
                      >
                        {matchStatusLabels[item.status]}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{item.evidence ?? "Sem evidência registrada"}</p>
                    <p className="text-xs text-slate-400">
                      {item.evidenceSection ?? "seção n/d"} • confiança {(item.confidence * 100).toFixed(0)}%
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h3 className="mb-3 font-semibold">Justificativa da classificação</h3>
              <ul className="list-disc pl-5 text-sm leading-6 text-slate-600">
                {(analysis.scoreBreakdown?.justification ?? []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Card>

            <Card>
              <h3 className="mb-3 font-semibold">Observações manuais</h3>
              <textarea className="w-full rounded-lg border border-slate-200 px-3 py-2" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
              <Button className="mt-3" disabled={!note.trim() || !analysis.candidateId} onClick={() => addNote.mutate()}>
                Salvar observação
              </Button>
              <div className="mt-4 space-y-2">
                {notes.data?.map((item) => (
                  <div key={item.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                    <p>{item.content}</p>
                    <p className="mt-1 text-xs text-slate-400">{new Date(item.createdAt).toLocaleString("pt-BR")}</p>
                  </div>
                ))}
              </div>
            </Card>
          </>
        ) : null}
      </div>
    </>
  );
}
