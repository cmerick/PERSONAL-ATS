import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { endpoints } from "../services/api";
import { AIProviderError } from "../lib/ai/AIProvider";
import { getAiProvider } from "../lib/ai/aiProviderRegistry";
import type { Job, JobRequirement, Resume } from "../types";

export type ResumeRunStage =
  | "queued"
  | "skipped"
  | "fetching_text"
  | "translating_in"
  | "prompting"
  | "translating_out"
  | "scoring"
  | "completed"
  | "failed"
  | "cancelled";

export interface ResumeRunItem {
  resumeId: string;
  analysisId?: string;
  name: string;
  stage: ResumeRunStage;
  at?: ResumeRunStage;
  message: string;
  error?: string;
}

export interface AnalysisProgress {
  total: number;
  current: number;
  resumeName: string;
  resumeId: string | null;
  stage: "idle" | "downloading" | "initializing" | "analyzing" | "saving" | "done" | "cancelled" | "error";
  downloadProgress: number | null;
  message: string;
  items: ResumeRunItem[];
}

const idle: AnalysisProgress = {
  total: 0,
  current: 0,
  resumeName: "",
  resumeId: null,
  stage: "idle",
  downloadProgress: null,
  message: "",
  items: [],
};

function patchItem(items: ResumeRunItem[], resumeId: string, patch: Partial<ResumeRunItem>) {
  return items.map((item) => (item.resumeId === resumeId ? { ...item, ...patch } : item));
}

export function useAnalysisRunner(jobId: string) {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState<AnalysisProgress>(idle);
  const abortRef = useRef<AbortController | null>(null);

  const mutation = useMutation({
    mutationFn: async (input: { job: Job; requirements: JobRequirement[]; resumes: Resume[] }) => {
      const controller = new AbortController();
      abortRef.current = controller;
      const analyzable = input.resumes.filter((item) => item.processingStatus === "EXTRACTED");
      if (!analyzable.length) {
        throw new Error("Não há currículos com texto extraído para analisar.");
      }

      const items: ResumeRunItem[] = analyzable.map((resume) => ({
        resumeId: resume.id,
        name: resume.originalFileName,
        stage: "queued",
        message: "Na fila",
      }));

      setProgress({
        total: analyzable.length,
        current: 0,
        resumeName: "",
        resumeId: null,
        stage: "initializing",
        downloadProgress: null,
        message: "Preparando o modelo...",
        items,
      });

      const report = {
        signal: controller.signal,
        onStage: (message: string) => {
          setProgress((current) => ({
            ...current,
            stage: "downloading",
            message,
          }));
        },
        onDownloadProgress: (value: number) => {
          setProgress((current) => ({
            ...current,
            stage: "downloading",
            downloadProgress: value,
            message: current.message || `Baixando o modelo: ${Math.round(value * 100)}%`,
          }));
        },
      };

      const provider = getAiProvider();
      await provider.ensureTranslator({ ...report, allowDownload: true });
      await provider.ensureLanguageModel(report);

      const created = (await endpoints.createAnalyses(
        jobId,
        analyzable.map((item) => item.id),
      )) as Array<{ resumeId: string; skipped: boolean; analysis?: { id: string; status: string }; reason?: string }>;

      let index = 0;
      for (const item of created) {
        const resume = analyzable.find((entry) => entry.id === item.resumeId);
        const name = resume?.originalFileName ?? item.resumeId;

        if (controller.signal.aborted) {
          setProgress((current) => ({
            ...current,
            stage: "cancelled",
            message: "Análise cancelada.",
            items: current.items.map((entry) =>
              entry.stage === "queued" || entry.resumeId === item.resumeId
                ? { ...entry, stage: "cancelled", message: "Cancelado" }
                : entry,
            ),
          }));
          break;
        }

        if (item.skipped || !item.analysis) {
          setProgress((current) => ({
            ...current,
            items: patchItem(current.items, item.resumeId, {
              stage: "skipped",
              message: item.reason ?? "Ignorado",
            }),
          }));
          continue;
        }

        index += 1;
        setProgress((current) => ({
          ...current,
          total: analyzable.length,
          current: index,
          resumeName: name,
          resumeId: item.resumeId,
          stage: "analyzing",
          downloadProgress: 1,
          message: `Currículo ${index} de ${analyzable.length}: buscando texto...`,
          items: patchItem(current.items, item.resumeId, {
            analysisId: item.analysis?.id,
            stage: "fetching_text",
            at: "fetching_text",
            message: "Buscando texto extraído",
          }),
        }));

        try {
          await endpoints.startAnalysis(item.analysis.id);
          const textPayload = (await endpoints.resumeText(item.resumeId)) as { extractedText: string };
          const started = performance.now();
          const payload = await provider.analyzeResume(
            {
              job: input.job,
              requirements: input.requirements,
              resumeText: textPayload.extractedText,
            },
            {
              signal: controller.signal,
              onStage: (stage, message) => {
                const mapped: ResumeRunStage =
                  stage === "translating_input"
                    ? "translating_in"
                    : stage === "prompting"
                      ? "prompting"
                      : "translating_out";
                setProgress((current) => ({
                  ...current,
                  stage: "analyzing",
                  message: `Currículo ${index} de ${analyzable.length}: ${message}`,
                  items: patchItem(current.items, item.resumeId, { stage: mapped, at: mapped, message }),
                }));
              },
            },
          );
          setProgress((current) => ({
            ...current,
            stage: "saving",
            message: `Currículo ${index} de ${analyzable.length}: calculando pontuação...`,
            items: patchItem(current.items, item.resumeId, {
              stage: "scoring",
              at: "scoring",
              message: "Calculando pontuação no backend",
            }),
          }));
          await endpoints.submitAnalysisResult(item.analysis.id, {
            payload,
            modelName: provider.name,
            modelVersion: provider.modelVersion,
            durationMs: Math.round(performance.now() - started),
          });
          setProgress((current) => ({
            ...current,
            items: patchItem(current.items, item.resumeId, {
              stage: "completed",
              message: "Concluído",
            }),
          }));
          await queryClient.invalidateQueries({ queryKey: ["analyses", jobId] });
        } catch (error) {
          if (controller.signal.aborted || (error instanceof AIProviderError && error.code === "ABORTED")) {
            await endpoints.cancelAnalysis(item.analysis.id);
            setProgress((current) => ({
              ...current,
              stage: "cancelled",
              message: "Análise cancelada.",
              items: current.items.map((entry) => {
                if (entry.resumeId === item.resumeId) {
                  return { ...entry, stage: "cancelled", message: "Cancelado" };
                }
                if (entry.stage === "queued") {
                  return { ...entry, stage: "cancelled", message: "Cancelado" };
                }
                return entry;
              }),
            }));
            break;
          }
          const message = error instanceof Error ? error.message : "Falha na análise";
          await endpoints.failAnalysis(item.analysis.id, message);
          setProgress((current) => ({
            ...current,
            items: patchItem(current.items, item.resumeId, {
              stage: "failed",
              message: "Falhou",
              error: message,
            }),
          }));
          await queryClient.invalidateQueries({ queryKey: ["analyses", jobId] });
        }
      }

      setProgress((current) => ({
        ...current,
        stage: current.stage === "cancelled" ? "cancelled" : "done",
        message: current.stage === "cancelled" ? current.message : "Análises concluídas.",
        resumeId: null,
      }));
    },
    onSettled: async () => {
      abortRef.current = null;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["job", jobId] }),
        queryClient.invalidateQueries({ queryKey: ["resumes", jobId] }),
        queryClient.invalidateQueries({ queryKey: ["analyses", jobId] }),
        queryClient.invalidateQueries({ queryKey: ["ranking", jobId] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard", jobId] }),
      ]);
    },
  });

  return {
    progress,
    isRunning: mutation.isPending,
    error: mutation.error,
    start: mutation.mutateAsync,
    cancel: () => abortRef.current?.abort(),
  };
}
