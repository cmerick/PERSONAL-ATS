import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { Bar, BarChart, Cell, Legend, Pie, PieChart, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Header } from "../../app/layout/Header";
import { JobNav } from "../jobs/jobNav";
import { Card, StatCard } from "../../shared/components/Card";
import { Spinner } from "../../shared/components/Spinner";
import { endpoints } from "../../shared/services/api";
import type { JobDashboard } from "../../shared/types";
import { bandLabels, categoryLabels, seniorityLabels } from "../../shared/lib/labels";

const bandColors = { HIGH: "#059669", GOOD: "#0284c7", MODERATE: "#d97706", LOW: "#dc2626" };

export function JobDashboardPage() {
  const { jobId } = useParams();
  const query = useQuery({
    queryKey: ["dashboard", jobId],
    queryFn: () => endpoints.dashboard(jobId!) as Promise<JobDashboard>,
    enabled: Boolean(jobId),
  });
  const data = query.data;

  const pieData = data
    ? Object.entries(data.bands).map(([key, value]) => ({
        name: bandLabels[key as keyof typeof bandLabels],
        value,
        color: bandColors[key as keyof typeof bandColors],
      }))
    : [];

  const seniorityData = data
    ? Object.entries(data.seniorityDistribution).map(([key, value]) => ({
        name: seniorityLabels[key as keyof typeof seniorityLabels] ?? key,
        value,
      }))
    : [];

  const radarData = data
    ? Object.values(
        data.requirementComparison.reduce<Record<string, { category: string; match: number; count: number }>>((acc, item) => {
          const current = acc[item.category] ?? { category: categoryLabels[item.category], match: 0, count: 0 };
          current.match += item.matchPercent;
          current.count += 1;
          acc[item.category] = current;
          return acc;
        }, {}),
      ).map((item) => ({ category: item.category, value: item.count ? Math.round(item.match / item.count) : 0 }))
    : [];

  return (
    <>
      <Header title="Dashboard da vaga" subtitle={data?.job.title ?? "Indicadores e gráficos de aderência"} />
      <div className="space-y-6 p-8">
        <JobNav />
        {query.isLoading ? <Spinner label="Carregando dashboard..." /> : null}
        {data ? (
          <>
            <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
              <StatCard label="Importados" value={data.totals.imported} />
              <StatCard label="Analisados" value={data.totals.analyzed} />
              <StatCard label="Pendentes" value={data.totals.pending} />
              <StatCard label="Média" value={data.totals.averageScore ?? "—"} />
              <StatCard label="Maior pontuação" value={data.totals.maxScore ?? "—"} />
              <StatCard label="Alta aderência" value={data.totals.highAdherence} />
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <Card className="h-80">
                <h3 className="mb-3 font-semibold">Ranking de candidatos</h3>
                <ResponsiveContainer>
                  <BarChart data={data.ranking} layout="vertical" margin={{ left: 24, right: 16 }}>
                    <XAxis type="number" domain={[0, 100]} />
                    <YAxis type="category" dataKey="name" width={140} />
                    <Tooltip />
                    <Bar dataKey="score" fill="#4f46e5" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
              <Card className="h-80">
                <h3 className="mb-3 font-semibold">Distribuição de aderência</h3>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100}>
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
              <Card className="h-80">
                <h3 className="mb-3 font-semibold">Comparação de requisitos</h3>
                <ResponsiveContainer>
                  <BarChart data={data.requirementComparison}>
                    <XAxis dataKey="name" hide />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="matchPercent" name="Atendidos" fill="#059669" />
                    <Bar dataKey="partialPercent" name="Parciais" fill="#d97706" />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
              <Card className="h-80">
                <h3 className="mb-3 font-semibold">Radar de competências</h3>
                <ResponsiveContainer>
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="category" />
                    <Radar dataKey="value" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.3} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </Card>
              <Card className="h-80 xl:col-span-2">
                <h3 className="mb-3 font-semibold">Distribuição de senioridade</h3>
                <ResponsiveContainer>
                  <BarChart data={seniorityData}>
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
