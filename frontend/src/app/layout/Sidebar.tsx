import { NavLink } from "react-router-dom";
import { BriefcaseBusiness, LayoutDashboard, Sparkles } from "lucide-react";
import { useAiAvailability } from "../../shared/hooks/useAiAvailability";
import { aiProviderLabel, useAiProviderId } from "../../shared/lib/ai/aiProviderRegistry";
import { translatorReadinessHints, translatorReadinessLabels } from "../../shared/lib/labels";
import { cn } from "../../shared/lib/cn";

const items = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/vagas", label: "Vagas", icon: BriefcaseBusiness },
  { to: "/configuracoes/ia", label: "Inteligência artificial", icon: Sparkles },
];

export function Sidebar() {
  const ai = useAiAvailability();
  const providerId = useAiProviderId();
  const translatorReadiness = ai.data?.usesTranslator ? ai.data.translatorReadiness : undefined;
  const translatorTone =
    translatorReadiness === "ready"
      ? "text-emerald-300"
      : translatorReadiness === "pending"
        ? "text-amber-300"
        : "text-rose-300";

  return (
    <aside className="flex w-72 shrink-0 flex-col bg-slate-950 text-slate-200">
      <div className="px-6 py-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-indigo-300 uppercase">ATS Pessoal</p>
        <h1 className="mt-2 text-xl font-bold text-white">Análise de Currículos</h1>
        <p className="mt-2 text-sm text-slate-400">
          {providerId === "ollama" ? "Classificação local com Ollama" : "Classificação local com Gemini Nano"}
        </p>
      </div>
      <nav className="flex flex-1 flex-col gap-1 px-3">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                isActive ? "bg-indigo-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white",
              )
            }
          >
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-2 px-6 py-5 text-xs text-slate-500">
        {translatorReadiness ? (
          <p className={cn("font-semibold", translatorTone)} title={translatorReadinessHints[translatorReadiness]}>
            {translatorReadinessLabels[translatorReadiness]}
          </p>
        ) : providerId === "ollama" ? (
          <p
            className={cn(
              "font-semibold",
              ai.data?.availability === "available"
                ? "text-emerald-300"
                : ai.data?.availability === "downloadable" || ai.data?.availability === "downloading"
                  ? "text-amber-300"
                  : "text-rose-300",
            )}
          >
            {ai.data?.availability === "available"
              ? `${aiProviderLabel(providerId)} no Ollama`
              : ai.data?.availability === "downloadable"
                ? "Modelo para baixar"
                : ai.data?.availability === "downloading"
                  ? "Baixando modelo"
                  : ai.data
                    ? "Ollama indisponível"
                    : "Verificando Ollama..."}
          </p>
        ) : (
          <p>Verificando tradutor...</p>
        )}
        <p>Execução 100% local • sem autenticação</p>
      </div>
    </aside>
  );
}
