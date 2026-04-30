import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import PlayClient from "./play-client";

type SearchParams = {
  deck?: string | string[];
  mode?: string | string[];
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser();

  const { deck, mode } = await searchParams;
  const deckSlug = Array.isArray(deck) ? deck[0] : deck ?? null;
  const modeSlug = Array.isArray(mode) ? mode[0] : mode ?? "all";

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
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-10">
      <PlayClient
        decks={decks}
        modes={modes}
        initialDeckSlug={deckSlug}
        initialMode={modeSlug}
      />
    </div>
  );
}
