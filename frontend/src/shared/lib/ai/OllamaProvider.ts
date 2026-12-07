import {
  AIProviderError,
  type AIInitializeOptions,
  type AIProvider,
  type AIProviderStatus,
  type AnalyzeResumeInput,
  type AnalyzeResumeOptions,
} from "./AIProvider";
import { SYSTEM_PROMPT_PT, buildUserPrompt } from "./prompts";
import { remapAnalysisRequirementIds, withShortRequirementIds } from "./requirementIds";
import { analysisResponseJsonSchema, analysisResultSchema, type AnalysisResultPayload } from "./schema";
import type { JobRequirement } from "../../types";
import { OLLAMA_MODEL, extractJsonText, ollamaBaseUrl, ollamaModelInstalled, pullProgress } from "./ollamaProtocol";

type OllamaTagsResponse = {
  models?: Array<{ name?: string; model?: string }>;
};

type OllamaChatResponse = {
  error?: string;
  message?: {
    content?: string;
    thinking?: string;
  };
};

type OllamaPullEvent = {
  status?: string;
  error?: string;
  completed?: number;
  total?: number;
};

const translatorUnused = {
  supported: false,
  ptToEn: "unsupported",
  enToPt: "unsupported",
  detector: "unsupported",
} as const;

function idleStatus(message: string, availability: AIProviderStatus["availability"], downloadProgress: number | null): AIProviderStatus {
  return {
    availability,
    downloadProgress,
    message,
    usesTranslator: false,
    translator: translatorUnused,
    translatorReady: true,
    translatorReadiness: "ready",
  };
}

export class OllamaProvider implements AIProvider {
  readonly name = OLLAMA_MODEL;
  readonly modelVersion = "ollama";
  readonly usesTranslator = false;
  private downloadProgress: number | null = null;
  private pulling = false;
  private languageModelInit: Promise<void> | null = null;

  async getStatus(): Promise<AIProviderStatus> {
    if (this.pulling) {
      return idleStatus("O gpt-oss:20b está sendo baixado no Ollama.", "downloading", this.downloadProgress);
    }

    try {
      const response = await fetch(`${ollamaBaseUrl()}/api/tags`);
      if (!response.ok) {
        return idleStatus("O Ollama respondeu com erro ao listar os modelos.", "unavailable", this.downloadProgress);
      }
      const body = (await response.json()) as OllamaTagsResponse;
      if (!ollamaModelInstalled(body.models ?? [])) {
        return idleStatus(
          "O modelo gpt-oss:20b não está instalado no Ollama. Inicie o download com um clique.",
          "downloadable",
          this.downloadProgress,
        );
      }
      return idleStatus(
        "gpt-oss:20b pronto no Ollama. A análise roda em português, na sua máquina.",
        "available",
        this.downloadProgress,
      );
    } catch {
      return idleStatus(
        "Ollama não está acessível em 127.0.0.1:11434. Confirme se o serviço está de pé.",
        "unavailable",
        this.downloadProgress,
      );
    }
  }

  async ensureTranslator() {
    return;
  }

  async ensureLanguageModel(options?: AIInitializeOptions) {
    if (this.languageModelInit) return this.languageModelInit;
    this.languageModelInit = this.openModel(options).finally(() => {
      this.languageModelInit = null;
    });
    return this.languageModelInit;
  }

  async initialize(options?: AIInitializeOptions) {
    await this.ensureLanguageModel(options);
  }

  async analyzeResume(input: AnalyzeResumeInput, options?: AnalyzeResumeOptions): Promise<AnalysisResultPayload> {
    await this.ensureLanguageModel({ signal: options?.signal });
    const requirements = withShortRequirementIds(input.requirements);
    const prompt = buildUserPrompt({
      job: input.job,
      requirements,
      resumeText: input.resumeText,
      language: "pt",
    });
    const schema = analysisResponseJsonSchema(requirements.map((item) => item.shortId));

    try {
      options?.onStage?.("prompting", "gpt-oss:20b interpretando o currículo...");
      const raw = await this.chat(prompt, schema, options?.signal);
      return this.parseAndRemap(raw, requirements);
    } catch (error) {
      if (options?.signal?.aborted || (error instanceof AIProviderError && error.code === "ABORTED")) {
        throw new AIProviderError("Análise cancelada.", "ABORTED");
      }
      if (error instanceof AIProviderError && error.code !== "PARSE") {
        throw error;
      }

      options?.onStage?.("prompting", "Nova tentativa no gpt-oss:20b...");
      const raw = await this.chat(
        `${prompt}\n\nResponda somente com JSON válido, sem markdown. Use requirementId R1, R2, R3, ...`,
        schema,
        options?.signal,
      );
      return this.parseAndRemap(raw, requirements);
    }
  }

  destroy() {
    this.pulling = false;
  }

  private async openModel(options?: AIInitializeOptions) {
    const status = await this.getStatus();
    if (status.availability === "available") return;
    if (status.availability === "downloadable") {
      await this.pull(options);
      return;
    }
    throw new AIProviderError(status.message, status.availability === "unsupported" ? "UNSUPPORTED" : "UNAVAILABLE");
  }

  private async pull(options?: AIInitializeOptions) {
    this.pulling = true;
    options?.onStage?.("Baixando gpt-oss:20b no Ollama...");
    try {
      const response = await fetch(`${ollamaBaseUrl()}/api/pull`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: options?.signal,
        body: JSON.stringify({ model: OLLAMA_MODEL, stream: true }),
      });
      if (!response.ok || !response.body) {
        const detail = await response.text().catch(() => "");
        throw new AIProviderError(detail || "Falha ao baixar o modelo no Ollama.", "DOWNLOAD");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          this.consumePullLine(line, options);
        }
      }
      if (buffer.trim()) this.consumePullLine(buffer, options);
      this.downloadProgress = 1;
      options?.onDownloadProgress?.(1);
    } catch (error) {
      if (options?.signal?.aborted) {
        throw new AIProviderError("Download cancelado.", "ABORTED");
      }
      if (error instanceof AIProviderError) throw error;
      throw new AIProviderError("Não foi possível baixar o modelo no Ollama.", "DOWNLOAD");
    } finally {
      this.pulling = false;
    }
  }

  private consumePullLine(line: string, options?: AIInitializeOptions) {
    const trimmed = line.trim();
    if (!trimmed) return;
    let event: OllamaPullEvent;
    try {
      event = JSON.parse(trimmed) as OllamaPullEvent;
    } catch {
      return;
    }
    if (event.error) {
      throw new AIProviderError(event.error, "DOWNLOAD");
    }
    const progress = pullProgress(event);
    if (progress !== null) {
      this.downloadProgress = progress;
      options?.onDownloadProgress?.(progress);
    }
    if (event.status) options?.onStage?.(event.status);
  }

  private async chat(prompt: string, schema: Record<string, unknown>, signal?: AbortSignal) {
    let response: Response;
    try {
      response = await fetch(`${ollamaBaseUrl()}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({
          model: OLLAMA_MODEL,
          stream: false,
          think: false,
          messages: [
            { role: "system", content: SYSTEM_PROMPT_PT },
            { role: "user", content: prompt },
          ],
          format: schema,
          options: { temperature: 0, num_ctx: 16384 },
        }),
      });
    } catch (error) {
      if (signal?.aborted) {
        throw new AIProviderError("Análise cancelada.", "ABORTED");
      }
      throw new AIProviderError(
        error instanceof Error ? error.message : "Não foi possível falar com o Ollama em 127.0.0.1:11434.",
        "UNAVAILABLE",
      );
    }

    if (!response.ok) {
      const detail = await response.text();
      throw new AIProviderError(detail || `Ollama respondeu ${response.status}.`, "RUNTIME");
    }

    const body = (await response.json()) as OllamaChatResponse;
    if (body.error) {
      throw new AIProviderError(body.error, "RUNTIME");
    }
    const content = body.message?.content?.trim() || body.message?.thinking?.trim() || "";
    if (!content) {
      throw new AIProviderError("Ollama devolveu uma resposta vazia.", "PARSE");
    }
    return extractJsonText(content);
  }

  private parseAndRemap(raw: string, requirements: Array<JobRequirement & { shortId: string }>): AnalysisResultPayload {
    try {
      const parsed: unknown = JSON.parse(raw);
      return remapAnalysisRequirementIds(analysisResultSchema.parse(parsed), requirements);
    } catch (error) {
      throw new AIProviderError(
        error instanceof Error ? `Resposta da IA inválida: ${error.message}` : "Resposta da IA inválida",
        "PARSE",
      );
    }
  }
}
