import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAiProvider, useAiProviderId } from "../lib/ai/aiProviderRegistry";

export function useAiAvailability() {
  const providerId = useAiProviderId();
  const query = useQuery({
    queryKey: ["ai-availability", providerId],
    queryFn: () => getAiProvider().getStatus(),
    refetchInterval: 15_000,
  });

  useEffect(() => {
    const provider = getAiProvider();
    if (!provider.usesTranslator) return;
    if (!query.data || query.data.translatorReady) return;
    if (query.data.translatorReadiness !== "ready") return;

    void provider
      .ensureTranslator({ allowDownload: false })
      .then(() => query.refetch())
      .catch(() => undefined);
  }, [providerId, query.data, query.refetch]);

  return query;
}
