export type ReviewState = {
  intervalDays: number;
  correctStreak: number;
  wrongStreak: number;
};

export type ReviewUpdate = {
  intervalDays: number;
  correctStreak: number;
  wrongStreak: number;
};

export function computeReviewUpdate(params: {
  wasCorrect: boolean;
  difficulty: number;
  previous?: ReviewState | null;
}): ReviewUpdate {
  const previous = params.previous ?? null;
  let correctStreak = previous?.correctStreak ?? 0;
  let wrongStreak = previous?.wrongStreak ?? 0;
  let intervalDays = 1;

  if (params.wasCorrect) {
    correctStreak += 1;
    wrongStreak = 0;
    const baseInterval = previous?.intervalDays ?? 0;
    const scaled = Math.max(
      1,
      Math.round((baseInterval || params.difficulty) * (1 + params.difficulty / 5)),
    );
    intervalDays = scaled + Math.min(2, correctStreak - 1);
  } else {
    wrongStreak += 1;
    correctStreak = 0;
    intervalDays = 1;
  }

  return {
    intervalDays,
    correctStreak,
    wrongStreak,
  };
}

export function clampDifficulty(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number.NaN;

  if (!Number.isFinite(parsed)) return null;

  const rounded = Math.round(parsed);
  if (rounded < 1 || rounded > 5) return null;
  return rounded;
}
