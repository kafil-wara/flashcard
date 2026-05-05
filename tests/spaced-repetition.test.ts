import { describe, expect, it } from "vitest";
import { computeReviewUpdate } from "@/lib/spaced-repetition";

describe("computeReviewUpdate", () => {
  it("scales interval on correct answers", () => {
    const update = computeReviewUpdate({
      wasCorrect: true,
      difficulty: 3,
      previous: null,
    });

    expect(update.intervalDays).toBe(5);
    expect(update.correctStreak).toBe(1);
    expect(update.wrongStreak).toBe(0);
  });

  it("adds streak bonus", () => {
    const update = computeReviewUpdate({
      wasCorrect: true,
      difficulty: 2,
      previous: {
        intervalDays: 5,
        correctStreak: 2,
        wrongStreak: 0,
      },
    });

    expect(update.intervalDays).toBe(9);
    expect(update.correctStreak).toBe(3);
    expect(update.wrongStreak).toBe(0);
  });

  it("resets on wrong answers", () => {
    const update = computeReviewUpdate({
      wasCorrect: false,
      difficulty: 4,
      previous: {
        intervalDays: 8,
        correctStreak: 4,
        wrongStreak: 0,
      },
    });

    expect(update.intervalDays).toBe(1);
    expect(update.correctStreak).toBe(0);
    expect(update.wrongStreak).toBe(1);
  });
});
