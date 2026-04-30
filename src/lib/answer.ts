export type AnswerResult = "correct" | "close" | "wrong";

export function normalizeAnswer(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\u00df/g, "ss")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string) {
  const aLen = a.length;
  const bLen = b.length;

  if (aLen === 0) return bLen;
  if (bLen === 0) return aLen;

  const matrix = Array.from({ length: aLen + 1 }, () =>
    new Array(bLen + 1).fill(0),
  );

  for (let i = 0; i <= aLen; i += 1) matrix[i][0] = i;
  for (let j = 0; j <= bLen; j += 1) matrix[0][j] = j;

  for (let i = 1; i <= aLen; i += 1) {
    for (let j = 1; j <= bLen; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }

  return matrix[aLen][bLen];
}

function isCloseMatch(input: string, target: string) {
  const length = Math.max(input.length, target.length);
  if (length === 0) return false;
  const maxDistance = Math.max(1, Math.floor(length * 0.2));
  return levenshtein(input, target) <= maxDistance;
}

export function classifyAnswer(input: string, answers: string[]): AnswerResult {
  const normalizedInput = normalizeAnswer(input);
  if (!normalizedInput) return "wrong";

  const normalizedAnswers = answers
    .map((answer) => normalizeAnswer(answer))
    .filter(Boolean);

  if (normalizedAnswers.includes(normalizedInput)) return "correct";

  for (const answer of normalizedAnswers) {
    if (isCloseMatch(normalizedInput, answer)) return "close";
  }

  return "wrong";
}
