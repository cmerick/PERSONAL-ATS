import { AlertCircle, Check, FileText, Languages, Sparkles, Calculator } from "lucide-react";
import { Badge } from "../../shared/components/Badge";
import { Card } from "../../shared/components/Card";
import { cn } from "../../shared/lib/cn";
import type { AnalysisProgress, ResumeRunItem, ResumeRunStage } from "../../shared/hooks/useAnalysisRunner";

const PIPELINE: Array<{ id: ResumeRunStage; label: string; icon: typeof FileText; translatorOnly?: boolean }> = [
  { id: "fetching_text", label: "Texto", icon: FileText },
  { id: "translating_in", label: "pt → en", icon: Languages, translatorOnly: true },
  { id: "prompting", label: "Modelo", icon: Sparkles },
  { id: "translating_out", label: "en → pt", icon: Languages, translatorOnly: true },
  { id: "scoring", label: "Pontuação", icon: Calculator },
];

const stageLabels: Record<ResumeRunStage, string> = {
  queued: "Na fila",
  skipped: "Ignorado",
  fetching_text: "Buscando texto",
  translating_in: "Traduzindo para inglês",
  prompting: "Modelo interpretando",
  translating_out: "Traduzindo evidências",
  scoring: "Calculando pontuação",
  completed: "Concluído",
  failed: "Falhou",
  cancelled: "Cancelado",
};

function stageIndex(stage: ResumeRunStage, order: ResumeRunStage[]) {
  if (stage === "completed") return order.length;
  if (stage === "queued" || stage === "skipped" || stage === "cancelled" || stage === "failed") return -1;
  return order.indexOf(stage);
}

function itemTone(stage: ResumeRunStage): "ok" | "warn" | "danger" | "info" | "neutral" {
  if (stage === "completed") return "ok";
  if (stage === "failed") return "danger";
  if (stage === "cancelled" || stage === "skipped") return "neutral";
  if (stage === "queued") return "neutral";
  return "info";
}

function Pipeline({
  item,
  steps,
}: {
  item: ResumeRunItem;
  steps: Array<{ id: ResumeRunStage; label: string; icon: typeof FileText }>;
}) {
  const order = steps.map((step) => step.id);
  const pointer = item.stage === "completed" ? "completed" : (item.at ?? item.stage);
  const current = stageIndex(pointer, order);

  return (
    <ol className="mt-3 flex flex-wrap items-center gap-1">
      {steps.map((step, index) => {
        const Icon = step.icon;
        const failed = item.stage === "failed" && current === index;
        const done = item.stage === "completed" || (current > index && !failed);
        const active = current === index && item.stage !== "completed" && item.stage !== "failed" && item.stage !== "cancelled";
        return (
          <li key={step.id} className="flex items-center gap-1">
            {index > 0 ? <span className="mx-0.5 h-px w-4 bg-slate-200" /> : null}
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold",
                done && "bg-emerald-50 text-emerald-700",
                active && "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200",
                failed && "bg-rose-50 text-rose-700",
                !done && !active && !failed && "bg-slate-100 text-slate-400",
              )}
            >
              {done ? <Check size={12} /> : failed ? <AlertCircle size={12} /> : <Icon size={12} className={active ? "animate-pulse" : undefined} />}
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function AnalysisRunBoard({
  progress,
  modelLabel = "Gemini Nano",
  usesTranslator = true,
}: {
  progress: AnalysisProgress;
  modelLabel?: string;
  usesTranslator?: boolean;
}) {
  const steps = PIPELINE.filter((step) => usesTranslator || !step.translatorOnly).map((step) =>
    step.id === "prompting" ? { ...step, label: modelLabel } : step,
  );
  if (progress.stage === "idle" && progress.items.length === 0) {
    return null;
  }

  const completed = progress.items.filter((item) => item.stage === "completed").length;
  const failed = progress.items.filter((item) => item.stage === "failed").length;
  const skipped = progress.items.filter((item) => item.stage === "skipped").length;
  const percent = progress.total ? Math.round(((completed + failed + skipped) / progress.total) * 100) : 0;
  const active = progress.items.find((item) => item.resumeId === progress.resumeId) ?? progress.items.find((item) =>
    ["fetching_text", "translating_in", "prompting", "translating_out", "scoring"].includes(item.stage),
  );

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-slate-900">
            {progress.stage === "done"
              ? "Lote concluído"
              : progress.stage === "cancelled"
                ? "Lote cancelado"
                : progress.stage === "downloading" || progress.stage === "initializing"
                  ? "Preparando o modelo"
                  : `Analisando currículo ${progress.current} de ${progress.total}`}
          </p>
          <p className="mt-1 text-sm text-slate-500">{progress.message}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge tone="ok">{completed} concluído(s)</Badge>
          {failed ? <Badge tone="danger">{failed} falha(s)</Badge> : null}
          {skipped ? <Badge>{skipped} ignorado(s)</Badge> : null}
        </div>
      </div>

      <div>
        <div className="mb-1 flex justify-between text-xs text-slate-500">
          <span>Progresso do lote</span>
          <span>
            {completed + failed + skipped}/{progress.total} • {percent}%
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${percent}%` }} />
        </div>
      </div>

      {progress.stage === "downloading" && progress.downloadProgress !== null ? (
        <progress className="w-full" max={1} value={progress.downloadProgress} />
      ) : null}

      {active ? (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
          <p className="text-xs font-semibold tracking-wide text-indigo-500 uppercase">Em andamento</p>
          <p className="mt-1 font-medium text-slate-900">{active.name}</p>
          <p className="text-sm text-indigo-700">{active.message}</p>
          <Pipeline item={active} steps={steps} />
        </div>
      ) : null}

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
        {progress.items.map((item) => (
          <li key={item.resumeId} className={cn("px-4 py-3", item.resumeId === progress.resumeId && "bg-slate-50")}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium text-slate-800">{item.name}</p>
                <p className="text-xs text-slate-500">{item.error ?? item.message}</p>
              </div>
              <Badge tone={itemTone(item.stage)}>
                {item.stage === "prompting" ? `${modelLabel} interpretando` : stageLabels[item.stage]}
              </Badge>
            </div>
            {item.stage !== "queued" && item.stage !== "skipped" && item.stage !== "cancelled" ? (
              <Pipeline item={item} steps={steps} />
            ) : null}
          </li>
        ))}
      </ul>
    </Card>
  );
}
