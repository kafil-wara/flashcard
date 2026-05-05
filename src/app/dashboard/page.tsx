import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export default async function Page() {
  const user = await requireUser();
  const [decks, modes] = await Promise.all([
    db.deck.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        sourceLanguage: true,
        targetLanguage: true,
      },
    }),
    db.cardType.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, color: true },
    }),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Dashboard
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Welcome back, {user.email}.
        </p>
      </div>

      <form
        className="flex flex-wrap items-end gap-4 rounded-2xl border border-slate-200 bg-white p-6"
        action="/play"
        method="get"
      >
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold uppercase text-slate-500" htmlFor="deck">
            Deck
          </label>
          <select
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            id="deck"
            name="deck"
            defaultValue={decks[0]?.slug}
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
            name="mode"
            defaultValue="all"
          >
            <option value="all">All types</option>
            {modes.map((mode) => (
              <option key={mode.id} value={mode.slug}>
                {mode.name}
              </option>
            ))}
          </select>
        </div>
        <button
          className="rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800"
          type="submit"
        >
          Start session
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        {decks.map((deck) => (
          <div
            key={deck.id}
            className="rounded-2xl border border-slate-200 bg-white p-6"
          >
            <div className="flex flex-col gap-2">
              <h2 className="text-lg font-semibold text-slate-900">{deck.name}</h2>
              <p className="text-sm text-slate-600">
                {deck.sourceLanguage} to {deck.targetLanguage}
              </p>
            </div>
            <div className="mt-4">
              <Link
                className="text-sm font-medium text-slate-900 hover:underline"
                href={`/play?deck=${deck.slug}&mode=all`}
              >
                Quick start
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
