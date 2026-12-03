import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { Header } from "../../app/layout/Header";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { endpoints } from "../../shared/services/api";
import type { Job } from "../../shared/types";
import { categoryLabels, employmentTypeLabels, jobStatusLabels, requirementKindLabels, seniorityLabels, workModelLabels } from "../../shared/lib/labels";
import { emptyRequirement, jobFormSchema, type JobFormValues } from "./jobFormSchema";
import { RequirementsExcelActions } from "./RequirementsExcelActions";

function selectOptions<T extends string>(labels: Record<T, string>) {
  return (Object.entries(labels) as Array<[T, string]>).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
}

export function JobFormPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(jobId);
  const jobQuery = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => endpoints.job(jobId!) as Promise<Job>,
    enabled: editing,
  });

  const form = useForm<JobFormValues>({
    resolver: zodResolver(jobFormSchema),
    defaultValues: {
      title: "",
      company: "",
      description: "",
      seniority: "MID",
      workModel: "HYBRID",
      employmentType: "CLT",
      status: "OPEN",
      requirements: [{ ...emptyRequirement }],
    },
  });

  const fields = useFieldArray({ control: form.control, name: "requirements" });
  const weights = form.watch("requirements")?.reduce((sum, item) => sum + Number(item.weight || 0), 0) ?? 0;

  useEffect(() => {
    if (!jobQuery.data) return;
    form.reset({
      title: jobQuery.data.title,
      company: jobQuery.data.company ?? "",
      description: jobQuery.data.description,
      seniority: jobQuery.data.seniority,
      workModel: jobQuery.data.workModel,
      employmentType: jobQuery.data.employmentType,
      status: jobQuery.data.status,
      requirements: jobQuery.data.requirements?.length
        ? jobQuery.data.requirements.map((item) => ({
            name: item.name,
            description: item.description,
            category: item.category,
            kind: item.kind,
            weight: item.weight,
          }))
        : [{ ...emptyRequirement }],
    });
  }, [form, jobQuery.data]);

  const mutation = useMutation({
    mutationFn: (values: JobFormValues) => {
      const payload = {
        ...values,
        company: values.company || null,
      };
      if (editing) {
        return endpoints.updateJob(jobId!, {
          title: payload.title,
          company: payload.company,
          description: payload.description,
          seniority: payload.seniority,
          workModel: payload.workModel,
          employmentType: payload.employmentType,
          status: payload.status,
        });
      }
      return endpoints.createJob(payload);
    },
    onSuccess: (job) => navigate(`/vagas/${(job as Job).id}`),
  });

  return (
    <>
      <Header title={editing ? "Editar vaga" : "Nova vaga"} subtitle="Defina a descrição e os pesos dos requisitos antes das análises" />
      <form className="space-y-6 p-8" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <Card className="grid gap-4 md:grid-cols-2">
          <label className="md:col-span-2 block text-sm font-medium">
            Título
            <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" {...form.register("title")} />
          </label>
          <label className="block text-sm font-medium">
            Empresa
            <input className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" {...form.register("company")} />
          </label>
          <label className="block text-sm font-medium">
            Senioridade
            <select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" {...form.register("seniority")}>
              {selectOptions(seniorityLabels)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Modelo
            <select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" {...form.register("workModel")}>
              {selectOptions(workModelLabels)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Contratação
            <select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" {...form.register("employmentType")}>
              {selectOptions(employmentTypeLabels)}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Status
            <select className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" {...form.register("status")}>
              {selectOptions(jobStatusLabels)}
            </select>
          </label>
          <label className="md:col-span-2 block text-sm font-medium">
            Descrição
            <textarea className="mt-1 min-h-36 w-full rounded-lg border border-slate-200 px-3 py-2" {...form.register("description")} />
          </label>
        </Card>

        {editing ? null : (
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Requisitos e pesos</h3>
              <p className="text-sm text-slate-500">Soma atual: {weights.toFixed(1)}. A API normaliza automaticamente para 100%.</p>
            </div>
            <Button type="button" variant="secondary" onClick={() => fields.append({ ...emptyRequirement })}>
              Adicionar requisito
            </Button>
          </div>
          <div className="mb-4">
            <RequirementsExcelActions
              onParsed={(rows) => {
                fields.replace(
                  rows.map((item) => ({
                    name: item.name,
                    description: item.description,
                    category: item.category,
                    kind: item.kind,
                    weight: item.weight,
                  })),
                );
              }}
            />
          </div>
          <div className="space-y-4">
            {fields.fields.map((field, index) => (
              <div key={field.id} className="grid gap-3 rounded-xl border border-slate-100 p-4 md:grid-cols-6">
                <input placeholder="Nome" className="rounded-lg border border-slate-200 px-3 py-2 md:col-span-2" {...form.register(`requirements.${index}.name`)} />
                <select className="rounded-lg border border-slate-200 px-3 py-2" {...form.register(`requirements.${index}.kind`)}>
                  {selectOptions(requirementKindLabels)}
                </select>
                <select className="rounded-lg border border-slate-200 px-3 py-2 md:col-span-2" {...form.register(`requirements.${index}.category`)}>
                  {selectOptions(categoryLabels)}
                </select>
                <input type="number" step="0.5" className="rounded-lg border border-slate-200 px-3 py-2" {...form.register(`requirements.${index}.weight`)} />
                <textarea placeholder="Descrição" className="rounded-lg border border-slate-200 px-3 py-2 md:col-span-5" {...form.register(`requirements.${index}.description`)} />
                <Button type="button" variant="ghost" onClick={() => fields.remove(index)}>
                  Remover
                </Button>
              </div>
            ))}
          </div>
        </Card>
        )}

        {form.formState.errors.requirements ? (
          <p className="text-sm text-rose-600">{form.formState.errors.requirements.message}</p>
        ) : null}
        {mutation.error ? <p className="text-sm text-rose-600">{mutation.error.message}</p> : null}

        <div className="flex gap-3">
          <Button type="submit" disabled={mutation.isPending}>
            {editing ? "Salvar vaga" : "Criar vaga"}
          </Button>
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
            Cancelar
          </Button>
        </div>
      </form>
    </>
  );
}
