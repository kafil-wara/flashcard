import { describe, expect, it } from "vitest";
import { classifyAnswer, normalizeAnswer } from "@/lib/answer";

describe("normalizeAnswer", () => {
  it("normalizes accents and punctuation", () => {
    expect(normalizeAnswer("Über groß! ")).toBe("uber gross");
  });

  it("collapses whitespace", () => {
    expect(normalizeAnswer("  hello   world ")).toBe("hello world");
  });
});

describe("classifyAnswer", () => {
  it("returns correct for exact match", () => {
    expect(classifyAnswer("Hallo", ["Hallo", "Hi"])).toBe("correct");
  });

  it("returns close for near match", () => {
    expect(classifyAnswer("halo", ["hallo"])).toBe("close");
  });

  it("returns wrong for empty input", () => {
    expect(classifyAnswer(" ", ["hallo"])).toBe("wrong");
  });
});
