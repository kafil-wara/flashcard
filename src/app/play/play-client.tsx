"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type DeckOption = {
  id: string;
  name: string;
  slug: string;
  sourceLanguage: string;
  targetLanguage: string;
};

type ModeOption = {
  id: string;
  name: string;
  slug: string;
  color: string;
};

type CardPayload = {
  id: string;
  prompt: string;
  deck: DeckOption;
  type: ModeOption;
  category: {
    id: string;
    name: string;
    slug: string;
  };
};

type QueueResponse = {
  card: CardPayload | null;
  isNew: boolean;
};

type AnswerResponse = {
  result: "correct" | "close" | "wrong";
  done: boolean;
  attemptNumber: number;
  allowedTries: number;
  correctAnswer: string;
};

type Props = {
  decks: DeckOption[];
  modes: ModeOption[];
  initialDeckSlug: string | null;
  initialMode: string | null;
};

export default function PlayClient({
  decks,
  modes,
  initialDeckSlug,
  initialMode,
}: Props) {
  const [deckSlug, setDeckSlug] = useState(
    initialDeckSlug ?? decks[0]?.slug ?? "",
  );
  const [mode, setMode] = useState(initialMode ?? "all");
  const [card, setCard] = useState<CardPayload | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [answer, setAnswer] = useState("");
  const [attemptNumber, setAttemptNumber] = useState(0);
  const [allowedTries, setAllowedTries] = useState(2);
  const [result, setResult] = useState<AnswerResponse["result"] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [correctAnswer, setCorrectAnswer] = useState<string | null>(null);
  const [showDifficulty, setShowDifficulty] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [wasCorrect, setWasCorrect] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [skipping, setSkipping] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const answerInputRef = useRef<HTMLInputElement>(null);

  const modeOptions = useMemo(
    () => [{ id: "all", name: "All types", slug: "all", color: "#0f172a" }, ...modes],
    [modes],
  );

  const resultStyles =
    result === "correct"
      ? "border-emerald-200 bg-emerald-50"
      : result === "close"
        ? "border-amber-200 bg-amber-50"
        : result === "wrong"
          ? "border-rose-200 bg-rose-50"
          : "border-slate-200 bg-white";

  const resetCardState = () => {
    setAnswer("");
    setAttemptNumber(0);
    setAllowedTries(2);
    setResult(null);
    setMessage(null);
    setCorrectAnswer(null);
    setShowDifficulty(false);
    setSkipped(false);
    setWasCorrect(null);
    setSkipping(false);
  };

  const fetchNextCard = async (activeDeck: string, activeMode: string) => {
    if (!activeDeck) return;
    setLoading(true);
    setError(null);
    resetCardState();

    const params = new URLSearchParams();
    params.set("deck", activeDeck);
    if (activeMode) params.set("mode", activeMode);

    const response = await fetch(`/api/queue?${params.toString()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      setError("Unable to load a card right now.");
      setCard(null);
      setLoading(false);
      return;
    }

    const data = (await response.json()) as QueueResponse;
    setCard(data.card);
    setIsNew(Boolean(data.isNew));
    setLoading(false);
  };

  useEffect(() => {
    fetchNextCard(deckSlug, mode);
  }, [deckSlug, mode]);

  useEffect(() => {
    if (!card || showDifficulty || loading) return;
    // Keep focus on the answer input when a new card appears.
    const frame = requestAnimationFrame(() => {
      answerInputRef.current?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, [card?.id, showDifficulty, loading]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!card || submitting || showDifficulty) return;

    if (!answer.trim()) {
      setMessage("Enter an answer to continue.");
      return;
    }

    setSubmitting(true);
    setMessage(null);

    const response = await fetch("/api/answer", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        cardId: card.id,
        answer,
        attemptNumber: attemptNumber + 1,
        allowedTries,
      }),
    });

    if (!response.ok) {
      setMessage("Unable to check that answer.");
      setSubmitting(false);
      return;
    }

    const data = (await response.json()) as AnswerResponse;
    const remaining = Math.max(0, data.allowedTries - data.attemptNumber);

    setAttemptNumber(data.attemptNumber);
    setAllowedTries(data.allowedTries);
    setResult(data.result);
    setCorrectAnswer(data.correctAnswer);

    if (data.result === "correct") {
      setMessage("Correct.");
    } else if (data.done && data.result === "close") {
      setMessage("Close. Review the answer below.");
    } else if (data.done) {
      setMessage("Wrong. Review the answer below.");
    } else if (data.result === "close") {
      setMessage(`Close. ${remaining} tries left.`);
    } else {
      setMessage(`Not quite. ${remaining} tries left.`);
    }

    if (data.done) {
      setShowDifficulty(true);
      setWasCorrect(data.result === "correct");
    }

    setAnswer("");
    setSubmitting(false);
  };

  // Skip completes the card without updating the spaced-repetition state.
  const handleSkip = async () => {
    // Allow skip anytime before review is shown.
    if (!card || submitting || showDifficulty || skipping) return;

    setSkipping(true);
    setMessage(null);

    const response = await fetch("/api/complete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        cardId: card.id,
        difficulty: 5,
        wasCorrect: false,
        skipped: true,
      }),
    });

    if (!response.ok) {
      setMessage("Unable to skip that card.");
      setSkipping(false);
      return;
    }

    const data = (await response.json()) as { correctAnswer?: string };

    setResult("wrong");
    setCorrectAnswer(data.correctAnswer ?? null);
    setMessage("Skipped. Review the answer below.");
    setShowDifficulty(true);
    setWasCorrect(false);
    setSkipped(true);
    setAnswer("");
    setSkipping(false);
  };

  const handleComplete = async (difficulty: number) => {
    if (!card || wasCorrect === null || completing) return;
    setCompleting(true);

    const response = await fetch("/api/complete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        cardId: card.id,
        difficulty,
        wasCorrect,
      }),
    });

    if (!response.ok) {
      setMessage("Unable to save progress.");
      setCompleting(false);
      return;
    }

    await fetchNextCard(deckSlug, mode);
    setCompleting(false);
  };

  useEffect(() => {
    if (!showDifficulty || skipped) return;
    // Allow number keys and shifted symbols to select difficulty.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (completing) return;
      let value: number | null = null;

      if (event.key >= "1" && event.key <= "5") {
        value = Number(event.key);
      } else {
        const symbolMap: Record<string, number> = {
          "!": 1,
          "@": 2,
          "#": 3,
          "\u00a3": 3,
          "\u00a7": 3,
          "\u00b7": 3,
          "$": 4,
          "%": 5,
        };

        value = symbolMap[event.key] ?? null;
      }

      if (value === null && event.code?.startsWith("Digit")) {
        value = Number(event.code.replace("Digit", ""));
      }
      if (value === null && event.code?.startsWith("Numpad")) {
        value = Number(event.code.replace("Numpad", ""));
      }
      if (value === null && event.keyCode >= 49 && event.keyCode <= 53) {
        value = event.keyCode - 48;
      }
      if (value === null && event.keyCode >= 97 && event.keyCode <= 101) {
        value = event.keyCode - 96;
      }

      if (!value || value < 1 || value > 5) return;
      event.preventDefault();
      handleComplete(value);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showDifficulty, skipped, completing, handleComplete]);


  if (!decks.length) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-sm text-slate-600">No decks are available yet.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap gap-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase text-slate-500" htmlFor="deck">
            Deck
          </label>
          <select
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            id="deck"
            value={deckSlug}
            onChange={(event) => setDeckSlug(event.target.value)}
          >
            {decks.map((deck) => (
              <option key={deck.id} value={deck.slug}>
                {deck.name} ({deck.sourceLanguage} to {deck.targetLanguage})
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase text-slate-500" htmlFor="mode">
            Mode
          </label>
          <select
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            id="mode"
            value={mode}
            onChange={(event) => setMode(event.target.value)}
          >
            {modeOptions.map((option) => (
              <option key={option.slug} value={option.slug}>
                {option.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={`rounded-2xl border p-8 transition-colors ${resultStyles}`}>
        {loading ? (
          <p className="text-sm text-slate-600">Loading card...</p>
        ) : error ? (
          <p className="text-sm text-rose-600">{error}</p>
        ) : !card ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-slate-600">
              No more cards right now. Try a different deck or mode.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600">
                {card.deck.name}
              </span>
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold text-white"
                style={{ backgroundColor: card.type.color }}
              >
                {card.type.name}
              </span>
              <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600">
                {card.category.name}
              </span>
              {isNew ? (
                <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                  New
                </span>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Prompt
              </p>
              <h2 className="text-2xl font-semibold text-slate-900">
                {card.prompt}
              </h2>
            </div>

            <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
              <label className="text-xs font-semibold uppercase text-slate-500" htmlFor="answer">
                Your answer
              </label>
              <input
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                id="answer"
                name="answer"
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                disabled={showDifficulty}
                autoComplete="off"
                ref={answerInputRef}
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  className="w-fit rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                  type="submit"
                  disabled={showDifficulty || submitting}
                >
                  {submitting ? "Checking..." : "Submit answer"}
                </button>
                <button
                  className="w-fit rounded-full border border-slate-200 px-5 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 disabled:opacity-60"
                  type="button"
                  onClick={handleSkip}
                  disabled={showDifficulty || submitting || skipping}
                >
                  {skipping ? "Skipping..." : "Skip"}
                </button>
              </div>
            </form>

            {message ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {message}
              </div>
            ) : null}

            {result ? (
              <div className="text-sm text-slate-600">
                Result: <span className="font-semibold text-slate-900">{result}</span>
              </div>
            ) : null}

            {correctAnswer && showDifficulty ? (
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                Correct answer: <span className="font-semibold text-slate-900">{correctAnswer}</span>
              </div>
            ) : null}

            {showDifficulty ? (
              skipped ? (
                <div className="flex flex-col gap-3">
                  <p className="text-sm font-medium text-slate-700">
                    Ready for the next card?
                  </p>
                  <button
                    className="w-fit rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                    type="button"
                    disabled={loading || skipping}
                    onClick={() => fetchNextCard(deckSlug, mode)}
                  >
                    Next card
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="text-sm font-medium text-slate-700">
                    Rate difficulty before moving on.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 disabled:opacity-60"
                        type="button"
                        disabled={completing}
                        onClick={() => handleComplete(value)}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500">
                    1 = Easy, 5 = Hard. Press 1 to 5.
                  </p>
                </div>
              )
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
