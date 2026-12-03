import { AIProviderError, type ModelAvailability, type TranslatorReadiness } from "./AIProvider";

type TranslatorCtor = typeof Translator;
type DetectorCtor = typeof LanguageDetector;
type TranslatorInstance = Awaited<ReturnType<TranslatorCtor["create"]>>;
type DetectorInstance = Awaited<ReturnType<DetectorCtor["create"]>>;

const CHUNK_SIZE = 1800;
const AVAILABILITY_TIMEOUT_MS = 4000;

export function settleWithTimeout<T>(promise: Promise<T>, fallback: T, ms = AVAILABILITY_TIMEOUT_MS): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

export interface TranslatorPairStatus {
  supported: boolean;
  ptToEn: ModelAvailability | "unsupported";
  enToPt: ModelAvailability | "unsupported";
  detector: ModelAvailability | "unsupported";
}

function getTranslatorApi(): TranslatorCtor | null {
  if (typeof globalThis === "undefined") return null;
  return "Translator" in globalThis ? (globalThis as typeof globalThis & { Translator: TranslatorCtor }).Translator : null;
}

function getDetectorApi(): DetectorCtor | null {
  if (typeof globalThis === "undefined") return null;
  return "LanguageDetector" in globalThis
    ? (globalThis as typeof globalThis & { LanguageDetector: DetectorCtor }).LanguageDetector
    : null;
}

async function readTranslatorAvailability(
  sourceLanguage: string,
  targetLanguage: string,
): Promise<ModelAvailability | "unsupported"> {
  const api = getTranslatorApi();
  if (!api) return "unsupported";
  try {
    return await settleWithTimeout(api.availability({ sourceLanguage, targetLanguage }), "downloadable");
  } catch {
    return "unavailable";
  }
}

async function readDetectorAvailability(): Promise<ModelAvailability | "unsupported"> {
  const api = getDetectorApi();
  if (!api) return "unsupported";
  try {
    return await settleWithTimeout(api.availability(), "downloadable");
  } catch {
    return "unavailable";
  }
}

function splitChunks(text: string): string[] {
  if (text.length <= CHUNK_SIZE) {
    return [text];
  }

  const paragraphs = text.split(/\n{2,}/);
  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    if ((current + "\n\n" + paragraph).length > CHUNK_SIZE && current) {
      chunks.push(current);
      current = "";
    }

    if (paragraph.length > CHUNK_SIZE) {
      for (let index = 0; index < paragraph.length; index += CHUNK_SIZE) {
        const slice = paragraph.slice(index, index + CHUNK_SIZE);
        if (current && current.length + slice.length > CHUNK_SIZE) {
          chunks.push(current);
          current = slice;
        } else {
          current = current ? `${current}\n${slice}` : slice;
        }
      }
    } else {
      current = current ? `${current}\n\n${paragraph}` : paragraph;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

export async function getTranslatorStatus(): Promise<TranslatorPairStatus> {
  const TranslatorApi = getTranslatorApi();
  const DetectorApi = getDetectorApi();

  const [ptToEn, enToPt, detector] = await Promise.all([
    readTranslatorAvailability("pt", "en"),
    readTranslatorAvailability("en", "pt"),
    readDetectorAvailability(),
  ]);

  return {
    supported: Boolean(TranslatorApi && DetectorApi),
    ptToEn,
    enToPt,
    detector,
  };
}

export function getTranslatorReadiness(
  status: TranslatorPairStatus,
  instanceReady = false,
): TranslatorReadiness {
  if (instanceReady) return "ready";
  if (!status.supported) return "unavailable";

  const values = [status.ptToEn, status.enToPt, status.detector];
  if (values.some((value) => value === "unsupported" || value === "unavailable")) {
    return "unavailable";
  }
  if (values.every((value) => value === "available")) {
    return "ready";
  }
  return "pending";
}

function packsAreLocal(status: TranslatorPairStatus) {
  return getTranslatorReadiness(status) === "ready";
}

export class ChromeTranslatorBridge {
  private ptToEn: TranslatorInstance | null = null;
  private enToPt: TranslatorInstance | null = null;
  private detector: DetectorInstance | null = null;
  private initPromise: Promise<void> | null = null;

  get isReady() {
    return Boolean(this.ptToEn && this.enToPt && this.detector);
  }

  async initialize(options?: {
    signal?: AbortSignal;
    onDownloadProgress?: (progress: number) => void;
    onStage?: (message: string) => void;
    allowDownload?: boolean;
  }) {
    if (this.isReady) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.open(options).finally(() => {
      this.initPromise = null;
    });
    return this.initPromise;
  }

  private async open(options?: {
    signal?: AbortSignal;
    onDownloadProgress?: (progress: number) => void;
    onStage?: (message: string) => void;
    allowDownload?: boolean;
  }) {
    const TranslatorApi = getTranslatorApi();
    const DetectorApi = getDetectorApi();

    if (!TranslatorApi || !DetectorApi) {
      throw new AIProviderError(
        "A Translator API ou o Language Detector não estão disponíveis neste Chrome.",
        "UNSUPPORTED",
      );
    }

    const status = await getTranslatorStatus();
    const local = packsAreLocal(status);
    if (!local && options?.allowDownload === false) {
      return;
    }

    const report = (loaded: number) => options?.onDownloadProgress?.(loaded);
    const describe = (downloading: string, opening: string) => (local ? opening : downloading);

    options?.onStage?.(describe("Preparando detector de idioma...", "Abrindo detector de idioma local..."));
    this.detector = await DetectorApi.create({
      signal: options?.signal,
      monitor(monitor) {
        monitor.addEventListener("downloadprogress", (event) => report(event.loaded * 0.1));
      },
    });

    const ptEnAvailability = status.ptToEn;
    if (ptEnAvailability === "unavailable") {
      throw new AIProviderError("O par de idiomas pt→en não está disponível neste dispositivo.", "UNAVAILABLE");
    }
    options?.onStage?.(
      describe("Baixando pacote de tradução português → inglês...", "Abrindo tradutor local português → inglês..."),
    );
    this.ptToEn = await TranslatorApi.create({
      sourceLanguage: "pt",
      targetLanguage: "en",
      signal: options?.signal,
      monitor(monitor) {
        monitor.addEventListener("downloadprogress", (event) => report(0.1 + event.loaded * 0.35));
      },
    });

    const enPtAvailability = status.enToPt;
    if (enPtAvailability === "unavailable") {
      throw new AIProviderError("O par de idiomas en→pt não está disponível neste dispositivo.", "UNAVAILABLE");
    }
    options?.onStage?.(
      describe("Baixando pacote de tradução inglês → português...", "Abrindo tradutor local inglês → português..."),
    );
    this.enToPt = await TranslatorApi.create({
      sourceLanguage: "en",
      targetLanguage: "pt",
      signal: options?.signal,
      monitor(monitor) {
        monitor.addEventListener("downloadprogress", (event) => report(0.45 + event.loaded * 0.2));
      },
    });
  }

  async detectLanguage(text: string): Promise<string | null> {
    if (!this.detector || !text.trim()) {
      return null;
    }

    const sample = text.slice(0, 1200);
    const results = await this.detector.detect(sample);
    const top = results[0];
    if (!top || (top.confidence ?? 0) < 0.4) {
      return null;
    }
    return top.detectedLanguage && top.detectedLanguage !== "und" ? top.detectedLanguage : null;
  }

  async toEnglish(text: string, options?: { signal?: AbortSignal }): Promise<string> {
    if (!text.trim()) return text;
    const language = await this.detectLanguage(text);
    if (language === "en") {
      return text;
    }
    return this.translateWith(this.ptToEn, text, options?.signal);
  }

  async toPortuguese(text: string, options?: { signal?: AbortSignal }): Promise<string> {
    if (!text.trim()) return text;
    return this.translateWith(this.enToPt, text, options?.signal);
  }

  async toPortugueseNullable(value: string | null, options?: { signal?: AbortSignal }): Promise<string | null> {
    if (value === null || !value.trim()) return value;
    return this.toPortuguese(value, options);
  }

  async toPortugueseList(values: string[], options?: { signal?: AbortSignal }): Promise<string[]> {
    const translated: string[] = [];
    for (const value of values) {
      translated.push(await this.toPortuguese(value, options));
    }
    return translated;
  }

  destroy() {
    this.ptToEn?.destroy();
    this.enToPt?.destroy();
    this.detector?.destroy();
    this.ptToEn = null;
    this.enToPt = null;
    this.detector = null;
  }

  private async translateWith(translator: TranslatorInstance | null, text: string, signal?: AbortSignal) {
    if (!translator) {
      throw new AIProviderError("Tradutor não inicializado.", "RUNTIME");
    }

    const parts: string[] = [];
    for (const chunk of splitChunks(text)) {
      if (signal?.aborted) {
        throw new AIProviderError("Análise cancelada.", "ABORTED");
      }
      parts.push(await translator.translate(chunk));
    }
    return parts.join("\n\n");
  }
}
