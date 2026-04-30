"use client";

import { useEffect, useMemo, useState } from "react";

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
  const [wasCorrect, setWasCorrect] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const modeOptions = useMemo(
    () => [{ id: "all", name: "All types", slug: "all", color: "#0f172a" }, ...modes],
    [modes],
  );

  const resetCardState = () => {
    setAnswer("");
    setAttemptNumber(0);
    setAllowedTries(2);
    setResult(null);
    setMessage(null);
    setCorrectAnswer(null);
    setShowDifficulty(false);
    setWasCorrect(null);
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
    } else if (data.result === "close") {
      setMessage(`Close. ${remaining} tries left.`);
    } else if (data.done) {
      setMessage("Wrong. Review the answer below.");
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
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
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
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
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

      <div className="rounded-2xl border border-slate-200 bg-white p-8">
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
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                id="answer"
                name="answer"
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                disabled={showDifficulty}
                autoComplete="off"
              />
              <button
                className="w-fit rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                type="submit"
                disabled={showDifficulty || submitting}
              >
                {submitting ? "Checking..." : "Submit answer"}
              </button>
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
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
