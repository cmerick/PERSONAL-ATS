import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Header } from "../../app/layout/Header";
import { Button } from "../../shared/components/Button";
import { EmptyState } from "../../shared/components/EmptyState";
import { Spinner } from "../../shared/components/Spinner";
import { StatCard } from "../../shared/components/Card";
import { endpoints } from "../../shared/services/api";
import type { OverviewDashboard } from "../../shared/types";
import { jobStatusLabels } from "../../shared/lib/labels";

export function OverviewPage() {
  const query = useQuery({
    queryKey: ["overview"],
    queryFn: () => endpoints.overview() as Promise<OverviewDashboard>,
  });

  return (
    <>
      <Header title="Dashboard geral" subtitle="Panorama das vagas, currículos e análises locais" />
      <div className="space-y-6 p-8">
        {query.isLoading ? <Spinner label="Carregando indicadores..." /> : null}
        {query.data ? (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Vagas" value={query.data.jobs} hint={`${query.data.openJobs} abertas`} />
              <StatCard label="Currículos importados" value={query.data.resumes} />
              <StatCard label="Análises concluídas" value={query.data.completedAnalyses} hint={`${query.data.analyses} no total`} />
              <StatCard
                label="Média de aderência"
                value={query.data.averageScore === null ? "—" : query.data.averageScore.toFixed(1)}
                hint={`${query.data.highAdherence} com alta aderência`}
              />
            </div>
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Vagas recentes</h3>
                <Link to="/vagas/nova">
                  <Button>Nova vaga</Button>
                </Link>
              </div>
              {query.data.recentJobs.length === 0 ? (
                <EmptyState
                  title="Nenhuma vaga cadastrada"
                  description="Comece cadastrando uma vaga e os requisitos que serão usados na análise dos currículos."
                  action={
                    <Link to="/vagas/nova">
                      <Button>Cadastrar vaga</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-medium">Vaga</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Currículos</th>
                        <th className="px-4 py-3 font-medium">Análises</th>
                      </tr>
                    </thead>
                    <tbody>
                      {query.data.recentJobs.map((job) => (
                        <tr key={job.id} className="border-t border-slate-100">
                          <td className="px-4 py-3">
                            <Link to={`/vagas/${job.id}`} className="font-semibold text-indigo-700 hover:underline">
                              {job.title}
                            </Link>
                            <p className="text-xs text-slate-400">{job.company ?? "Empresa não informada"}</p>
                          </td>
                          <td className="px-4 py-3">{jobStatusLabels[job.status]}</td>
                          <td className="px-4 py-3">{job._count?.resumes ?? 0}</td>
                          <td className="px-4 py-3">{job._count?.analyses ?? 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </>
  );
}
