import { useQuery } from "@tanstack/react-query";
import { useParams, useSearchParams } from "react-router-dom";
import { Legend, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { Header } from "../../app/layout/Header";
import { JobNav } from "../jobs/jobNav";
import { Badge } from "../../shared/components/Badge";
import { Card } from "../../shared/components/Card";
import { EmptyState } from "../../shared/components/EmptyState";
import { ScoreBar } from "../../shared/components/ScoreBar";
import { endpoints } from "../../shared/services/api";
import { categoryLabels, matchStatusLabels, seniorityLabels } from "../../shared/lib/labels";
import type { RequirementCategory, RequirementMatchStatus } from "../../shared/types";

interface ComparisonResponse {
  requirements: Array<{ id: string; name: string }>;
  candidates: Array<{
    analysisId: string;
    name: string;
    professionalTitle: string | null;
    score: number | null;
    estimatedSeniority: keyof typeof seniorityLabels | null;
    estimatedYears: number | null;
    strengths: string[];
    attentionPoints: string[];
    evaluations: Array<{
      requirementId: string;
      name: string;
      status: RequirementMatchStatus;
      assignedScore: number;
    }>;
    radar: Array<{ category: RequirementCategory; value: number }>;
  }>;
}

const colors = ["#4f46e5", "#0ea5e9", "#059669", "#d97706"];

export function ComparisonPage() {
  const { jobId } = useParams();
  const [params] = useSearchParams();
  const ids = (params.get("ids") ?? "").split(",").filter(Boolean);
  const query = useQuery({
    queryKey: ["comparison", jobId, ids.join(",")],
    queryFn: () => endpoints.comparison(jobId!, ids) as Promise<ComparisonResponse>,
    enabled: Boolean(jobId) && ids.length >= 2,
  });

  const radarData =
    query.data?.candidates[0]?.radar.map((item) => {
      const row: Record<string, string | number> = { category: categoryLabels[item.category] };
      query.data?.candidates.forEach((candidate) => {
        row[candidate.name] = candidate.radar.find((entry) => entry.category === item.category)?.value ?? 0;
      });
      return row;
    }) ?? [];

  return (
    <>
      <Header title="Comparação" subtitle="Compare dois ou mais candidatos da mesma vaga" />
      <div className="space-y-6 p-8">
        <JobNav />
        {ids.length < 2 ? (
          <EmptyState title="Selecione candidatos" description="No ranking, marque ao menos dois candidatos e clique em Comparar." />
        ) : null}
        {query.data ? (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {query.data.candidates.map((candidate) => (
                <Card key={candidate.analysisId}>
                  <h3 className="font-semibold">{candidate.name}</h3>
                  <p className="text-sm text-slate-500">{candidate.professionalTitle ?? "Cargo não identificado"}</p>
                  <div className="mt-3">
                    <ScoreBar score={candidate.score ?? 0} />
                  </div>
                  <p className="mt-2 text-sm">
                    {candidate.estimatedSeniority ? seniorityLabels[candidate.estimatedSeniority] : "Senioridade n/d"} •{" "}
                    {candidate.estimatedYears ?? "?"} anos
                  </p>
                </Card>
              ))}
            </div>
            <Card className="h-96">
              <h3 className="mb-3 font-semibold">Radar de competências</h3>
              <ResponsiveContainer>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="category" />
                  <Tooltip />
                  <Legend />
                  {query.data.candidates.map((candidate, index) => (
                    <Radar key={candidate.analysisId} name={candidate.name} dataKey={candidate.name} stroke={colors[index % colors.length]} fill={colors[index % colors.length]} fillOpacity={0.15} />
                  ))}
                </RadarChart>
              </ResponsiveContainer>
            </Card>
            <Card>
              <h3 className="mb-3 font-semibold">Requisitos</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr>
                      <th className="py-2">Requisito</th>
                      {query.data.candidates.map((candidate) => (
                        <th key={candidate.analysisId} className="py-2">
                          {candidate.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.requirements.map((requirement) => (
                      <tr key={requirement.id} className="border-t border-slate-100">
                        <td className="py-2 font-medium">{requirement.name}</td>
                        {query.data?.candidates.map((candidate) => {
                          const evaluation = candidate.evaluations.find((item) => item.requirementId === requirement.id);
                          return (
                            <td key={candidate.analysisId} className="py-2">
                              <Badge>{evaluation ? matchStatusLabels[evaluation.status] : "—"}</Badge>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        ) : null}
      </div>
    </>
  );
}
