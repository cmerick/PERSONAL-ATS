import { useState } from "react";
import { Header } from "../../app/layout/Header";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { useAiAvailability } from "../../shared/hooks/useAiAvailability";
import {
  AI_PROVIDER_OPTIONS,
  aiProviderLabel,
  getAiProvider,
  setAiProvider,
  useAiProviderId,
} from "../../shared/lib/ai/aiProviderRegistry";
import { cn } from "../../shared/lib/cn";
import { translatorReadinessLabels } from "../../shared/lib/labels";

export function AiSettingsPage() {
  const providerId = useAiProviderId();
  const query = useAiAvailability();
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const modelLabel = aiProviderLabel(providerId);
  const usesTranslator = providerId === "gemini-nano";

  async function initialize() {
    setBusy(true);
    setProgress(null);
    setMessage(usesTranslator ? "Inicializando Gemini Nano..." : "Conferindo gpt-oss:20b no Ollama...");
    try {
      await getAiProvider().initialize({
        onStage: (stage) => setMessage(stage),
        onDownloadProgress: (value) => {
          setProgress(value);
          setMessage((current) => current || `Download do modelo: ${Math.round(value * 100)}%`);
        },
      });
      setMessage(usesTranslator ? "Gemini Nano e Translator prontos." : "gpt-oss:20b pronto no Ollama.");
      await query.refetch();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao inicializar o modelo");
    } finally {
      setBusy(false);
    }
  }

  const data = query.data;

  return (
    <>
      <Header
        title="Inteligência artificial"
        subtitle={
          usesTranslator
            ? "Gemini Nano via Prompt API do Google Chrome, executado no próprio navegador"
            : "gpt-oss:20b via Ollama, executado na sua máquina"
        }
      />
      <div className="space-y-6 p-8">
        <Card>
          <h3 className="font-semibold">Modelo da análise</h3>
          <p className="mt-2 text-sm text-slate-600">
            A troca vale para as próximas análises. A pontuação continua sendo calculada no backend.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {AI_PROVIDER_OPTIONS.map((option) => {
              const selected = providerId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setMessage("");
                    setProgress(null);
                    setAiProvider(option.id);
                  }}
                  className={cn(
                    "rounded-xl border px-4 py-3 text-left transition disabled:opacity-60",
                    selected ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500" : "border-slate-200 hover:bg-slate-50",
                  )}
                >
                  <p className="font-semibold text-slate-900">{option.label}</p>
                  <p className="mt-1 text-sm text-slate-600">{option.description}</p>
                </button>
              );
            })}
          </div>
        </Card>
        <Card>
          <h3 className="font-semibold">Status do modelo</h3>
          <p className="mt-2 text-sm text-slate-600">{data?.message ?? "Verificando disponibilidade..."}</p>
          <dl className="mt-4 grid gap-3 text-sm md:grid-cols-3">
            <div>
              <dt className="text-slate-500">Provedor</dt>
              <dd className="font-semibold">{modelLabel}</dd>
            </div>
            <div>
              <dt className="text-slate-500">{usesTranslator ? "Gemini Nano" : "Ollama"}</dt>
              <dd className="font-semibold">{data?.availability ?? "—"}</dd>
            </div>
            {usesTranslator ? (
              <>
                <div>
                  <dt className="text-slate-500">Selo do tradutor</dt>
                  <dd className="font-semibold">
                    {data?.translatorReadiness ? translatorReadinessLabels[data.translatorReadiness] : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Instância aberta</dt>
                  <dd className="font-semibold">{data?.translatorReady ? "Sim" : "Não"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Tradutor pt → en</dt>
                  <dd className="font-semibold">{data?.translator?.ptToEn ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Tradutor en → pt</dt>
                  <dd className="font-semibold">{data?.translator?.enToPt ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Detector de idioma</dt>
                  <dd className="font-semibold">{data?.translator?.detector ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Uso de contexto</dt>
                  <dd className="font-semibold">
                    {data?.quota?.contextUsage ?? "—"} / {data?.quota?.contextWindow ?? "—"}
                  </dd>
                </div>
              </>
            ) : (
              <div>
                <dt className="text-slate-500">Tradutor</dt>
                <dd className="font-semibold">Não utilizado</dd>
              </div>
            )}
            <div>
              <dt className="text-slate-500">Download</dt>
              <dd className="font-semibold">{progress === null ? "—" : `${Math.round(progress * 100)}%`}</dd>
            </div>
          </dl>
          {progress !== null ? <progress className="mt-4 w-full" max={1} value={progress} /> : null}
          <div className="mt-5 flex gap-3">
            <Button
              disabled={
                busy ||
                (usesTranslator &&
                  (data?.availability === "unsupported" || data?.availability === "unavailable") &&
                  data?.translatorReadiness === "unavailable")
              }
              onClick={() => void initialize()}
            >
              {usesTranslator
                ? data?.translatorReadiness === "pending"
                  ? "Baixar tradutor e modelo"
                  : "Inicializar / baixar modelo"
                : data?.availability === "downloadable"
                  ? "Baixar gpt-oss:20b"
                  : "Verificar Ollama"}
            </Button>
            <Button variant="secondary" onClick={() => void query.refetch()}>
              Atualizar status
            </Button>
          </div>
          {message ? <p className="mt-3 text-sm text-indigo-700">{message}</p> : null}
        </Card>
        <Card>
          <h3 className="font-semibold">Requisitos e limitações</h3>
          {usesTranslator ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">
              <li>Use o Google Chrome desktop (a Prompt API está disponível a partir do Chrome 148).</li>
              <li>
                O download do tradutor e do Gemini Nano exige um clique, espaço em disco e, na primeira vez, conexão de
                rede. Nas visitas seguintes o ATS só abre o pacote local no boot, sem baixar de novo.
              </li>
              <li>Currículos nunca são enviados a APIs externas de IA. O texto extraído permanece no Chrome local.</li>
              <li>O modelo extrai evidências; a pontuação final é calculada de forma determinística no backend.</li>
              <li>
                A Prompt API não inclui português. O ATS traduz vaga e currículo com a Translator API do Chrome (pt → en),
                analisa em inglês e devolve os textos descritivos em português (en → pt).
              </li>
            </ul>
          ) : (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">
              <li>O Ollama precisa estar em execução em 127.0.0.1:11434, com o modelo gpt-oss:20b instalado.</li>
              <li>O frontend fala com o Ollama pelo caminho /ollama do servidor de desenvolvimento.</li>
              <li>A análise sai em português. O tradutor do Chrome fica de fora neste modo.</li>
              <li>Currículos nunca são enviados a APIs externas de IA. O texto fica na sua máquina.</li>
              <li>O modelo extrai evidências; a pontuação final é calculada de forma determinística no backend.</li>
              <li>A primeira análise pode levar mais tempo enquanto o Ollama carrega o modelo na memória.</li>
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
