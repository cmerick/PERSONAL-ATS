import {
  AIProviderError,
  type AIInitializeOptions,
  type AIProvider,
  type AIProviderStatus,
  type AnalyzeResumeInput,
  type AnalyzeResumeOptions,
} from "./AIProvider";
import { chromeSessionOptions, getLanguageModel } from "./chromeLanguageModel";
import { localizeAnalysisResult } from "./localizeAnalysis";
import { SYSTEM_PROMPT, buildUserPrompt } from "./prompts";
import { remapAnalysisRequirementIds, withShortRequirementIds } from "./requirementIds";
import { analysisResponseJsonSchema, analysisResultSchema, type AnalysisResultPayload } from "./schema";
import type { JobRequirement } from "../../types";
import { ChromeTranslatorBridge, getTranslatorReadiness, getTranslatorStatus, settleWithTimeout } from "./translator";

type LanguageModelSession = Awaited<ReturnType<typeof LanguageModel.create>>;

function availabilityMessage(availability: AIProviderStatus["availability"]) {
  switch (availability) {
    case "unsupported":
      return "A Prompt API não está disponível neste navegador. Use o Google Chrome recente em desktop.";
    case "unavailable":
      return "O Gemini Nano não pode ser usado neste dispositivo. Verifique os requisitos de hardware e espaço em disco.";
    case "downloadable":
      return "O Gemini Nano ainda precisa ser baixado. Inicie o download a partir de um clique.";
    case "downloading":
      return "O Gemini Nano está sendo baixado.";
    case "available":
      return "Gemini Nano pronto.";
  }
}

export class GeminiNanoProvider implements AIProvider {
  readonly name = "gemini-nano";
  readonly modelVersion = "chrome-prompt-api";
  readonly usesTranslator = true;
  private session: LanguageModelSession | null = null;
  private translator = new ChromeTranslatorBridge();
  private downloadProgress: number | null = null;
  private translatorInit: Promise<void> | null = null;
  private languageModelInit: Promise<void> | null = null;

  async getStatus(): Promise<AIProviderStatus> {
    const LanguageModelApi = getLanguageModel();
    const translator = await getTranslatorStatus();
    const translatorReady = this.translator.isReady;
    const translatorReadiness = getTranslatorReadiness(translator, translatorReady);

    let availability: AIProviderStatus["availability"] = "unsupported";
    if (LanguageModelApi) {
      try {
        availability = await settleWithTimeout(LanguageModelApi.availability(chromeSessionOptions), "downloadable");
      } catch {
        availability = await settleWithTimeout(LanguageModelApi.availability(), "downloadable");
      }
    }

    let message = availabilityMessage(availability);
    if (translatorReadiness === "unavailable") {
      message = translator.supported
        ? `${message} O tradutor on-device não pode ser usado neste dispositivo.`
        : "A Translator API não está disponível. Ela é necessária porque o Gemini Nano não analisa português nativamente.";
    } else if (translatorReadiness === "pending") {
      message = `${message} Tradutor pendente: clique uma vez em Inteligência artificial para baixar o pacote.`;
    } else if (translatorReady && availability === "available") {
      message = "Gemini Nano e tradutor prontos. Textos em português usam o pacote local (pt ↔ en).";
    } else if (translatorReadiness === "ready") {
      message = `${message} Pacote de tradução já está neste Chrome.`;
    }

    return {
      availability,
      downloadProgress: this.downloadProgress,
      message,
      usesTranslator: true,
      translator,
      translatorReady,
      translatorReadiness,
      quota: this.session
        ? {
            contextUsage: "inputUsage" in this.session ? Number(this.session.inputUsage) : undefined,
            contextWindow: "inputQuota" in this.session ? Number(this.session.inputQuota) : undefined,
          }
        : undefined,
    };
  }

  async ensureTranslator(options?: AIInitializeOptions) {
    if (this.translator.isReady) return;
    if (this.translatorInit) return this.translatorInit;

    this.translatorInit = this.translator
      .initialize({
        signal: options?.signal,
        allowDownload: options?.allowDownload ?? true,
        onStage: options?.onStage,
        onDownloadProgress: (progress) => {
          this.downloadProgress = progress;
          options?.onDownloadProgress?.(progress);
        },
      })
      .finally(() => {
        this.translatorInit = null;
      });

    return this.translatorInit;
  }

  async ensureLanguageModel(options?: AIInitializeOptions) {
    if (this.session) return;
    if (this.languageModelInit) return this.languageModelInit;

    this.languageModelInit = this.openLanguageModel(options).finally(() => {
      this.languageModelInit = null;
    });
    return this.languageModelInit;
  }

  async initialize(options?: AIInitializeOptions) {
    await this.ensureTranslator({ ...options, allowDownload: options?.allowDownload ?? true });
    await this.ensureLanguageModel(options);
  }

  private async openLanguageModel(options?: AIInitializeOptions) {
    const LanguageModelApi = getLanguageModel();
    if (!LanguageModelApi) {
      throw new AIProviderError("Prompt API indisponível neste navegador.", "UNSUPPORTED");
    }

    options?.onStage?.("Inicializando Gemini Nano...");
    const availability = await LanguageModelApi.availability(chromeSessionOptions).catch(() =>
      LanguageModelApi.availability(),
    );

    if (availability === "unavailable") {
      throw new AIProviderError(
        "Gemini Nano indisponível neste dispositivo. Consulte chrome://on-device-internals e os requisitos de hardware.",
        "UNAVAILABLE",
      );
    }

    const translatorReady = this.translator.isReady;
    const createOptions: LanguageModelCreateOptions = {
      signal: options?.signal,
      expectedInputs: chromeSessionOptions.expectedInputs,
      expectedOutputs: chromeSessionOptions.expectedOutputs,
      initialPrompts: [{ role: "system", content: SYSTEM_PROMPT }],
      monitor: (monitor) => {
        monitor.addEventListener("downloadprogress", (event) => {
          const progress = translatorReady ? event.loaded : 0.65 + event.loaded * 0.35;
          this.downloadProgress = progress;
          options?.onDownloadProgress?.(progress);
        });
      },
    };

    try {
      this.session = await LanguageModelApi.create({
        ...createOptions,
        samplingMode: "most-predictable",
      } as LanguageModelCreateOptions);
    } catch {
      this.session = await LanguageModelApi.create(createOptions);
    }

    this.session.addEventListener("contextoverflow", () => {
      console.warn("Janela de contexto do Gemini Nano excedida; o Chrome pode descartar turnos anteriores.");
    });
  }

  async analyzeResume(input: AnalyzeResumeInput, options?: AnalyzeResumeOptions): Promise<AnalysisResultPayload> {
    await this.ensureTranslator({ signal: options?.signal, allowDownload: true });
    await this.ensureLanguageModel({ signal: options?.signal });

    if (!this.session) {
      throw new AIProviderError("Sessão do modelo não inicializada.", "RUNTIME");
    }

    options?.onStage?.("translating_input", "Traduzindo vaga e currículo para inglês...");
    const jobTitle = await this.translator.toEnglish(input.job.title, options);
    const jobDescription = await this.translator.toEnglish(input.job.description, options);
    const company = input.job.company ? await this.translator.toEnglish(input.job.company, options) : null;
    const resumeText = await this.translator.toEnglish(input.resumeText, options);

    const requirements = [];
    for (const requirement of withShortRequirementIds(input.requirements)) {
      requirements.push({
        ...requirement,
        nameEn: await this.translator.toEnglish(requirement.name, options),
        descriptionEn: await this.translator.toEnglish(requirement.description, options),
      });
    }

    const cloned = await this.session.clone({ signal: options?.signal });
    const prompt = buildUserPrompt({
      job: {
        title: jobTitle,
        company,
        description: jobDescription,
        seniority: input.job.seniority,
      },
      requirements,
      resumeText,
    });
    const schema = analysisResponseJsonSchema(requirements.map((item) => item.shortId));

    try {
      options?.onStage?.("prompting", "Gemini Nano interpretando o currículo...");
      const raw = await cloned.prompt(prompt, {
        signal: options?.signal,
        responseConstraint: schema,
      });
      const parsed = this.parseAndRemap(raw, requirements);
      options?.onStage?.("translating_output", "Traduzindo evidências para português...");
      return localizeAnalysisResult(parsed, this.translator, input.requirements, options?.signal);
    } catch (error) {
      if (options?.signal?.aborted) {
        throw new AIProviderError("Análise cancelada.", "ABORTED");
      }

      options?.onStage?.("prompting", "Nova tentativa no Gemini Nano...");
      const raw = await cloned.prompt(`${prompt}\n\nReply with valid JSON only, without markdown. Use requirementId values R1, R2, R3, ...`, {
        signal: options?.signal,
        responseConstraint: schema,
      });
      const parsed = this.parseAndRemap(raw, requirements);
      options?.onStage?.("translating_output", "Traduzindo evidências para português...");
      return localizeAnalysisResult(parsed, this.translator, input.requirements, options?.signal);
    } finally {
      cloned.destroy();
    }
  }

  destroy() {
    this.session?.destroy();
    this.session = null;
    this.translator.destroy();
  }

  private parseAndRemap(
    raw: string,
    requirements: Array<JobRequirement & { shortId: string }>,
  ): AnalysisResultPayload {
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
