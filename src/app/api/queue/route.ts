import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

const cardSelect = {
  id: true,
  prompt: true,
  deck: {
    select: {
      id: true,
      name: true,
      slug: true,
      sourceLanguage: true,
      targetLanguage: true,
    },
  },
  type: {
    select: {
      id: true,
      name: true,
      slug: true,
      color: true,
    },
  },
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
};

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const deckSlug = url.searchParams.get("deck");
  const mode = url.searchParams.get("mode") ?? "all";

  const deck = deckSlug
    ? await db.deck.findFirst({
        where: { slug: deckSlug, isActive: true },
        select: {
          id: true,
          name: true,
          slug: true,
          sourceLanguage: true,
          targetLanguage: true,
        },
      })
    : await db.deck.findFirst({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          slug: true,
          sourceLanguage: true,
          targetLanguage: true,
        },
      });

  if (!deck) {
    return NextResponse.json({ error: "Deck not found" }, { status: 404 });
  }

  const modeFilter =
    mode && mode !== "all" ? { type: { slug: mode } } : {};

  const dueCard = await db.userCard.findFirst({
    where: {
      userId: user.id,
      nextReviewAt: { lte: new Date() },
      card: {
        deckId: deck.id,
        isActive: true,
        ...modeFilter,
      },
    },
    orderBy: { nextReviewAt: "asc" },
    select: { card: { select: cardSelect } },
  });

  if (dueCard?.card) {
    return NextResponse.json({ card: dueCard.card, isNew: false });
  }

  const newCard = await db.card.findFirst({
    where: {
      deckId: deck.id,
      isActive: true,
      ...modeFilter,
      userCards: { none: { userId: user.id } },
    },
    orderBy: { createdAt: "asc" },
    select: cardSelect,
  });

  return NextResponse.json({ card: newCard, isNew: true });
}
