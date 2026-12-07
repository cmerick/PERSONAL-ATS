import { useSyncExternalStore } from "react";
import type { AIProvider } from "./AIProvider";
import { GeminiNanoProvider } from "./GeminiNanoProvider";
import { OllamaProvider } from "./OllamaProvider";

export type AiProviderId = "gemini-nano" | "ollama";

export const AI_PROVIDER_OPTIONS: Array<{ id: AiProviderId; label: string; description: string }> = [
  {
    id: "ollama",
    label: "Ollama · gpt-oss:20b",
    description: "Modelo local na sua máquina. A análise sai em português.",
  },
  {
    id: "gemini-nano",
    label: "Gemini Nano",
    description: "Prompt API do Chrome, com tradução local pt ↔ en.",
  },
];

const STORAGE_KEY = "ats.ai-provider";

const providers: Record<AiProviderId, AIProvider> = {
  ollama: new OllamaProvider(),
  "gemini-nano": new GeminiNanoProvider(),
};

function readId(): AiProviderId {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "ollama" || stored === "gemini-nano") return stored;
  } catch {
    return "ollama";
  }
  return "ollama";
}

let currentId: AiProviderId = readId();
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function getAiProviderId() {
  return currentId;
}

export function getAiProvider(): AIProvider {
  return providers[currentId];
}

export function setAiProvider(id: AiProviderId) {
  if (id === currentId) return;
  providers[currentId].destroy();
  currentId = id;
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // sessão sem armazenamento local ainda troca o provedor nesta aba
  }
  emit();
}

export function subscribeAiProvider(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAiProviderId() {
  return useSyncExternalStore(subscribeAiProvider, getAiProviderId, getAiProviderId);
}

export function aiProviderLabel(id: AiProviderId) {
  return id === "ollama" ? "gpt-oss:20b" : "Gemini Nano";
}
