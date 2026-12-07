export function keepLatest<T>(items: T[], keyOf: (item: T) => string, createdAt: (item: T) => Date): T[] {
  const latest = new Map<string, T>();

  for (const item of items) {
    const key = keyOf(item);
    const current = latest.get(key);
    if (!current || createdAt(item) > createdAt(current)) {
      latest.set(key, item);
    }
  }

  return [...latest.values()];
}
