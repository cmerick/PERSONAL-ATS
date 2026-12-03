export interface WeightedItem {
  id: string;
  weight: number;
}

export const CRITERIA_VERSION = "1.0.0";

export function normalizeWeights(items: WeightedItem[]): Record<string, number> {
  if (items.length === 0) {
    return {};
  }

  const sanitized = items.map((item) => ({
    id: item.id,
    weight: Number.isFinite(item.weight) && item.weight > 0 ? item.weight : 0,
  }));

  const total = sanitized.reduce((sum, item) => sum + item.weight, 0);

  if (total <= 0) {
    const equal = 100 / sanitized.length;
    return Object.fromEntries(sanitized.map((item) => [item.id, equal]));
  }

  return Object.fromEntries(sanitized.map((item) => [item.id, (item.weight / total) * 100]));
}

export function sumWeights(items: WeightedItem[]): number {
  return items.reduce((sum, item) => sum + (Number.isFinite(item.weight) ? item.weight : 0), 0);
}

export function weightsNeedNormalization(items: WeightedItem[], tolerance = 0.05): boolean {
  return Math.abs(sumWeights(items) - 100) > tolerance;
}
