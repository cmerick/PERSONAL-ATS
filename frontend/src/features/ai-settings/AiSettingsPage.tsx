import { useState } from "react";
import { Header } from "../../app/layout/Header";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { useAiAvailability } from "../../shared/hooks/useAiAvailability";
import { aiProvider } from "../../shared/lib/ai/GeminiNanoProvider";
import { translatorReadinessLabels } from "../../shared/lib/labels";

export function AiSettingsPage() {
  const query = useAiAvailability();
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function initialize() {
    setBusy(true);
    setMessage("Inicializando Gemini Nano...");
    try {
      await aiProvider.initialize({
        onStage: (stage) => setMessage(stage),
        onDownloadProgress: (value) => {
          setProgress(value);
          setMessage((current) => current || `Download dos modelos: ${Math.round(value * 100)}%`);
        },
      });
      setMessage("Gemini Nano e Translator prontos.");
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
      <Header title="Inteligência artificial" subtitle="Gemini Nano via Prompt API do Google Chrome, executado no próprio navegador" />
      <div className="space-y-6 p-8">
        <Card>
          <h3 className="font-semibold">Status do modelo</h3>
          <p className="mt-2 text-sm text-slate-600">{data?.message ?? "Verificando disponibilidade..."}</p>
          <dl className="mt-4 grid gap-3 text-sm md:grid-cols-3">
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
              <dt className="text-slate-500">Gemini Nano</dt>
              <dd className="font-semibold">{data?.availability ?? "—"}</dd>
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
                ((data?.availability === "unsupported" || data?.availability === "unavailable") &&
                  data?.translatorReadiness === "unavailable")
              }
              onClick={() => void initialize()}
            >
              {data?.translatorReadiness === "pending" ? "Baixar tradutor e modelo" : "Inicializar / baixar modelo"}
            </Button>
            <Button variant="secondary" onClick={() => void query.refetch()}>
              Atualizar status
            </Button>
          </div>
          {message ? <p className="mt-3 text-sm text-indigo-700">{message}</p> : null}
        </Card>
        <Card>
          <h3 className="font-semibold">Requisitos e limitações</h3>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">
            <li>Use o Google Chrome desktop (a Prompt API está disponível a partir do Chrome 148).</li>
            <li>
              O download do tradutor e do Gemini Nano exige um clique, espaço em disco e, na primeira vez, conexão de
              rede. Nas visitas seguintes o ATS só abre o pacote local no boot, sem baixar de novo.
            </li>
            <li>Currículos nunca são enviados a APIs externas de IA. O texto extraído permanece no Chrome local.</li>
            <li>O modelo extrai evidências; a pontuação final é calculada de forma determinística no backend.</li>
            <li>
              A Prompt API não inclui português. O ATS traduz vaga e currículo com a Translator API do Chrome (pt → en), analisa em inglês e devolve os textos descritivos em português (en → pt).
            </li>
          </ul>
        </Card>
      </div>
    </>
  );
}
