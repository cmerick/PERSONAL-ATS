import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMemo, useState } from "react";
import { Header } from "../../app/layout/Header";
import { JobNav } from "../jobs/jobNav";
import { Badge } from "../../shared/components/Badge";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { EmptyState } from "../../shared/components/EmptyState";
import { ScoreBar } from "../../shared/components/ScoreBar";
import { endpoints } from "../../shared/services/api";
import type { RankingItem, Seniority } from "../../shared/types";
import { humanEvaluationLabels, seniorityLabels } from "../../shared/lib/labels";

export function RankingPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [seniority, setSeniority] = useState<Seniority | "">("");
  const [minScore, setMinScore] = useState("");
  const [mandatory, setMandatory] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (seniority) params.set("seniority", seniority);
    if (minScore) params.set("minScore", minScore);
    if (mandatory !== "all") params.set("mandatoryCoverage", mandatory);
    const value = params.toString();
    return value ? `?${value}` : "";
  }, [search, seniority, minScore, mandatory]);

  const ranking = useQuery({
    queryKey: ["ranking", jobId, queryString],
    queryFn: () => endpoints.ranking(jobId!, queryString) as Promise<RankingItem[]>,
    enabled: Boolean(jobId),
  });

  const toggle = (id: string) => {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  return (
    <>
      <Header title="Ranking" subtitle="Ordenado pela pontuação determinística de aderência" />
      <div className="space-y-6 p-8">
        <JobNav />
        <Card className="grid gap-3 md:grid-cols-5">
          <input className="rounded-lg border border-slate-200 px-3 py-2" placeholder="Buscar por nome" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="rounded-lg border border-slate-200 px-3 py-2" value={seniority} onChange={(e) => setSeniority(e.target.value as Seniority | "")}>
            <option value="">Senioridade</option>
            {Object.entries(seniorityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <input className="rounded-lg border border-slate-200 px-3 py-2" type="number" placeholder="Pontuação mínima" value={minScore} onChange={(e) => setMinScore(e.target.value)} />
          <select className="rounded-lg border border-slate-200 px-3 py-2" value={mandatory} onChange={(e) => setMandatory(e.target.value)}>
            <option value="all">Obrigatórios</option>
            <option value="complete">Todos atendidos</option>
            <option value="partial">Parciais</option>
            <option value="missing">Nenhum atendido</option>
          </select>
          <Button disabled={selected.length < 2} onClick={() => navigate(`/vagas/${jobId}/comparacao?ids=${selected.join(",")}`)}>
            Comparar ({selected.length})
          </Button>
        </Card>

        {ranking.data?.length === 0 ? (
          <EmptyState title="Sem candidatos ranqueados" description="Conclua análises para ver o ranking desta vaga." />
        ) : null}

        <div className="space-y-3">
          {ranking.data?.map((item) => (
            <Card key={item.analysisId} className="grid items-center gap-4 md:grid-cols-12">
              <label className="md:col-span-1 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={selected.includes(item.analysisId)} onChange={() => toggle(item.analysisId)} />
                #{item.position}
              </label>
              <div className="md:col-span-3">
                <Link className="font-semibold text-indigo-700 hover:underline" to={`/vagas/${jobId}/candidatos/${item.analysisId}`}>
                  {item.name}
                </Link>
                <p className="text-xs text-slate-500">{item.professionalTitle ?? "Cargo não identificado"}</p>
              </div>
              <div className="md:col-span-2 text-sm">
                {item.estimatedSeniority ? seniorityLabels[item.estimatedSeniority] : "—"}
                <p className="text-xs text-slate-400">{item.estimatedYears ? `${item.estimatedYears} anos` : "experiência n/d"}</p>
              </div>
              <div className="md:col-span-3">
                <ScoreBar score={item.score ?? 0} />
              </div>
              <div className="md:col-span-3 text-sm">
                <p>
                  Obrigatórios {item.mandatoryMatched}/{item.mandatoryTotal}
                </p>
                <Badge tone="neutral">{humanEvaluationLabels[item.humanEvaluationStatus]}</Badge>
              </div>
              <div className="md:col-span-12 grid gap-3 text-sm md:grid-cols-2">
                <p>
                  <span className="font-medium text-emerald-700">Pontos positivos: </span>
                  {item.strengths.slice(0, 2).join(" • ") || "—"}
                </p>
                <p>
                  <span className="font-medium text-amber-700">Atenção: </span>
                  {item.attentionPoints.slice(0, 2).join(" • ") || "—"}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
