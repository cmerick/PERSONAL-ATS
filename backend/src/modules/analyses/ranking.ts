export interface RankableCandidate {
  analysisId: string;
  score: number | null;
  mandatoryMatched: number;
  estimatedYears: number | null;
}

export function sortRanking<T extends RankableCandidate>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const scoreA = a.score ?? -1;
    const scoreB = b.score ?? -1;
    if (scoreB !== scoreA) return scoreB - scoreA;
    if (b.mandatoryMatched !== a.mandatoryMatched) return b.mandatoryMatched - a.mandatoryMatched;
    return (b.estimatedYears ?? -1) - (a.estimatedYears ?? -1);
  });
}

export function withPositions<T extends RankableCandidate>(items: T[]) {
  return sortRanking(items).map((item, index) => ({
    ...item,
    position: index + 1,
  }));
}
