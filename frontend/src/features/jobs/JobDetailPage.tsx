import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { Header } from "../../app/layout/Header";
import { Badge } from "../../shared/components/Badge";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { Spinner } from "../../shared/components/Spinner";
import { JobNav } from "./jobNav";
import { endpoints } from "../../shared/services/api";
import type { Job, JobRequirement } from "../../shared/types";
import { categoryLabels, employmentTypeLabels, jobStatusLabels, requirementKindLabels, seniorityLabels, workModelLabels } from "../../shared/lib/labels";
import { useState } from "react";
import { RequirementsExcelActions } from "./RequirementsExcelActions";

export function JobDetailPage() {
  const { jobId } = useParams();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => endpoints.job(jobId!) as Promise<Job>,
    enabled: Boolean(jobId),
  });
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [newRequirement, setNewRequirement] = useState({
    name: "",
    description: "",
    category: "FRAMEWORK" as JobRequirement["category"],
    kind: "MANDATORY" as JobRequirement["kind"],
    weight: 10,
  });

  const addRequirement = useMutation({
    mutationFn: () => endpoints.createRequirement(jobId!, newRequirement),
    onSuccess: () => {
      setNewRequirement({ name: "", description: "", category: "FRAMEWORK", kind: "MANDATORY", weight: 10 });
      void queryClient.invalidateQueries({ queryKey: ["job", jobId] });
    },
  });
  const removeRequirement = useMutation({
    mutationFn: (id: string) => endpoints.deleteRequirement(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["job", jobId] }),
  });
  const saveWeights = useMutation({
    mutationFn: () => {
      const items = (query.data?.requirements ?? []).map((item) => ({
        id: item.id,
        weight: weights[item.id] ?? item.weight,
      }));
      return endpoints.updateWeights(jobId!, items);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["job", jobId] }),
  });

  const job = query.data;
  const requirements = job?.requirements ?? [];

  return (
    <>
      <Header title={job?.title ?? "Vaga"} subtitle={job?.company ?? "Carregando detalhes"} />
      <div className="space-y-6 p-8">
        <JobNav />
        {query.isLoading ? <Spinner label="Carregando vaga..." /> : null}
        {job ? (
          <>
            <div className="flex flex-wrap gap-2">
              <Badge tone="brand">{seniorityLabels[job.seniority]}</Badge>
              <Badge>{workModelLabels[job.workModel]}</Badge>
              <Badge>{employmentTypeLabels[job.employmentType]}</Badge>
              <Badge tone={job.status === "OPEN" ? "ok" : "neutral"}>{jobStatusLabels[job.status]}</Badge>
              <Link to={`/vagas/${job.id}/editar`} className="ml-auto">
                <Button variant="secondary">Editar dados da vaga</Button>
              </Link>
            </div>
            <Card>
              <h3 className="mb-2 font-semibold">Descrição</h3>
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">{job.description}</p>
            </Card>
            <Card>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Requisitos e pesos</h3>
                  <p className="text-sm text-slate-500">Ajustar pesos recalcula o ranking sem reexecutar a IA.</p>
                </div>
                <Button onClick={() => saveWeights.mutate()} disabled={saveWeights.isPending}>
                  Salvar pesos
                </Button>
              </div>
              <div className="mb-5 rounded-xl border border-slate-100 p-4">
                <RequirementsExcelActions
                  jobId={job.id}
                  persist
                  onImported={() => {
                    void queryClient.invalidateQueries({ queryKey: ["job", jobId] });
                  }}
                />
              </div>
              <div className="space-y-3">
                {requirements.map((requirement: JobRequirement) => (
                  <div key={requirement.id} className="grid items-center gap-3 rounded-xl border border-slate-100 p-3 md:grid-cols-12">
                    <div className="md:col-span-4">
                      <p className="font-medium">{requirement.name}</p>
                      <p className="text-xs text-slate-500">{requirement.description}</p>
                    </div>
                    <div className="md:col-span-3 text-sm text-slate-500">{categoryLabels[requirement.category]}</div>
                    <div className="md:col-span-2">
                      <Badge tone={requirement.kind === "MANDATORY" ? "danger" : "info"}>
                        {requirementKindLabels[requirement.kind]}
                      </Badge>
                    </div>
                    <label className="md:col-span-2 text-sm">
                      Peso
                      <input
                        type="number"
                        step="0.5"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5"
                        defaultValue={requirement.weight}
                        onChange={(event) =>
                          setWeights((current) => ({ ...current, [requirement.id]: Number(event.target.value) }))
                        }
                      />
                      <span className="text-xs text-slate-400">
                        Normalizado: {(requirement.normalizedWeight ?? 0).toFixed(1)}%
                      </span>
                    </label>
                    <button className="text-sm text-rose-600" onClick={() => removeRequirement.mutate(requirement.id)}>
                      Excluir
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-6 grid gap-3 rounded-xl bg-slate-50 p-4 md:grid-cols-6">
                <input className="rounded-lg border border-slate-200 px-3 py-2 md:col-span-2" placeholder="Novo requisito" value={newRequirement.name} onChange={(e) => setNewRequirement((c) => ({ ...c, name: e.target.value }))} />
                <input className="rounded-lg border border-slate-200 px-3 py-2 md:col-span-2" placeholder="Descrição" value={newRequirement.description} onChange={(e) => setNewRequirement((c) => ({ ...c, description: e.target.value }))} />
                <select className="rounded-lg border border-slate-200 px-3 py-2" value={newRequirement.kind} onChange={(e) => setNewRequirement((c) => ({ ...c, kind: e.target.value as JobRequirement["kind"] }))}>
                  {Object.entries(requirementKindLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <Button type="button" disabled={!newRequirement.name || !newRequirement.description} onClick={() => addRequirement.mutate()}>
                  Incluir
                </Button>
              </div>
            </Card>
          </>
        ) : null}
      </div>
    </>
  );
}
