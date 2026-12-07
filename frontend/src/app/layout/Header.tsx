import { useAiAvailability } from "../../shared/hooks/useAiAvailability";
import { Badge } from "../../shared/components/Badge";
import { aiProviderLabel, useAiProviderId, type AiProviderId } from "../../shared/lib/ai/aiProviderRegistry";
import { translatorReadinessHints, translatorReadinessLabels } from "../../shared/lib/labels";
import type { ModelAvailability } from "../../shared/lib/ai/AIProvider";

function statusLabel(providerId: AiProviderId, availability: ModelAvailability) {
  const model = aiProviderLabel(providerId);
  if (availability === "available") return `${model} pronto`;
  if (availability === "downloadable") return "Modelo para download";
  if (availability === "downloading") return "Baixando modelo";
  if (providerId === "ollama") return "Ollama indisponível";
  if (availability === "unavailable") return "IA indisponível";
  return "Chrome necessário";
}

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  const ai = useAiAvailability();
  const providerId = useAiProviderId();
  const availability = ai.data?.availability ?? "unsupported";
  const translatorReadiness = ai.data?.usesTranslator ? ai.data.translatorReadiness : undefined;
  const tone =
    availability === "available" ? "ok" : availability === "downloadable" || availability === "downloading" ? "warn" : "danger";

  const label = statusLabel(providerId, availability);

  const translatorTone =
    translatorReadiness === "ready" ? "ok" : translatorReadiness === "pending" ? "warn" : "danger";

  return (
    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 bg-white px-8 py-5">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {translatorReadiness ? (
          <Badge tone={translatorTone} title={translatorReadinessHints[translatorReadiness]}>
            {translatorReadinessLabels[translatorReadiness]}
          </Badge>
        ) : null}
        <Badge tone={tone}>{label}</Badge>
      </div>
    </header>
  );
}
