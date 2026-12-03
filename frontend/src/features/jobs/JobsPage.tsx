import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Header } from "../../app/layout/Header";
import { Badge } from "../../shared/components/Badge";
import { Button } from "../../shared/components/Button";
import { EmptyState } from "../../shared/components/EmptyState";
import { Spinner } from "../../shared/components/Spinner";
import { endpoints } from "../../shared/services/api";
import type { Job } from "../../shared/types";
import { jobStatusLabels, seniorityLabels } from "../../shared/lib/labels";

export function JobsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["jobs"],
    queryFn: () => endpoints.jobs() as Promise<Job[]>,
  });
  const remove = useMutation({
    mutationFn: (id: string) => endpoints.deleteJob(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["jobs"] }),
  });

  return (
    <>
      <Header title="Vagas" subtitle="Cadastre oportunidades e os requisitos usados na classificação" />
      <div className="space-y-5 p-8">
        <div className="flex justify-end">
          <Link to="/vagas/nova">
            <Button>Nova vaga</Button>
          </Link>
        </div>
        {query.isLoading ? <Spinner label="Carregando vagas..." /> : null}
        {query.data?.length === 0 ? (
          <EmptyState title="Nenhuma vaga" description="Crie a primeira vaga para começar a importar currículos." />
        ) : null}
        {query.data && query.data.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Título</th>
                  <th className="px-4 py-3 font-medium">Senioridade</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Currículos</th>
                  <th className="px-4 py-3 font-medium">Média</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {query.data.map((job) => (
                  <tr key={job.id} className="border-t border-slate-100">
                    <td className="px-4 py-3">
                      <Link className="font-semibold text-indigo-700 hover:underline" to={`/vagas/${job.id}`}>
                        {job.title}
                      </Link>
                      <p className="text-xs text-slate-400">{job.company ?? "—"}</p>
                    </td>
                    <td className="px-4 py-3">{seniorityLabels[job.seniority]}</td>
                    <td className="px-4 py-3">
                      <Badge tone={job.status === "OPEN" ? "ok" : job.status === "PAUSED" ? "warn" : "neutral"}>
                        {jobStatusLabels[job.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">{job._count?.resumes ?? 0}</td>
                    <td className="px-4 py-3">{job.averageScore === null || job.averageScore === undefined ? "—" : job.averageScore.toFixed(1)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/vagas/${job.id}/editar`} className="mr-3 text-slate-500 hover:text-indigo-700">
                        Editar
                      </Link>
                      <button className="text-rose-600" onClick={() => remove.mutate(job.id)}>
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
