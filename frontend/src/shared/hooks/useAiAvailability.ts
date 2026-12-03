import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { aiProvider } from "../lib/ai/GeminiNanoProvider";

export function useAiAvailability() {
  const query = useQuery({
    queryKey: ["ai-availability"],
    queryFn: () => aiProvider.getStatus(),
    refetchInterval: 15_000,
  });

  useEffect(() => {
    if (!query.data || query.data.translatorReady) return;
    if (query.data.translatorReadiness !== "ready") return;

    void aiProvider
      .ensureTranslator({ allowDownload: false })
      .then(() => query.refetch())
      .catch(() => undefined);
  }, [query.data, query.refetch]);

  return query;
}
