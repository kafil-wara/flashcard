import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

function clampDifficulty(value: unknown) {
  const numberValue = Number(value);
  if (Number.isNaN(numberValue)) return 1;
  return Math.min(5, Math.max(1, Math.round(numberValue)));
}

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.cardId !== "string") {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const difficulty = clampDifficulty(body.difficulty);
  const wasCorrect = Boolean(body.wasCorrect);
  const now = new Date();

  const existing = await db.userCard.findUnique({
    where: { userId_cardId: { userId: user.id, cardId: body.cardId } },
    select: {
      intervalDays: true,
      correctStreak: true,
      wrongStreak: true,
    },
  });

  let intervalDays = 1;
  let correctStreak = existing?.correctStreak ?? 0;
  let wrongStreak = existing?.wrongStreak ?? 0;

  if (wasCorrect) {
    correctStreak += 1;
    wrongStreak = 0;
    const baseInterval = existing?.intervalDays ?? 0;
    const scaled = Math.max(
      1,
      Math.round((baseInterval || difficulty) * (1 + difficulty / 5)),
    );
    intervalDays = scaled + Math.min(2, correctStreak - 1);
  } else {
    wrongStreak += 1;
    correctStreak = 0;
    intervalDays = 1;
  }

  const nextReviewAt = addDays(now, intervalDays);

  await db.userCard.upsert({
    where: { userId_cardId: { userId: user.id, cardId: body.cardId } },
    update: {
      difficulty,
      intervalDays,
      lastReviewedAt: now,
      nextReviewAt,
      correctStreak,
      wrongStreak,
    },
    create: {
      userId: user.id,
      cardId: body.cardId,
      difficulty,
      intervalDays,
      lastReviewedAt: now,
      nextReviewAt,
      correctStreak,
      wrongStreak,
    },
  });

  const day = startOfUtcDay(now);
  const updateData: { completedCount: { increment: number }; correctCount?: { increment: number } } = {
    completedCount: { increment: 1 },
  };

  if (wasCorrect) {
    updateData.correctCount = { increment: 1 };
  }

  await db.dailyActivity.upsert({
    where: { userId_date: { userId: user.id, date: day } },
    update: updateData,
    create: {
      userId: user.id,
      date: day,
      completedCount: 1,
      correctCount: wasCorrect ? 1 : 0,
    },
  });

  return NextResponse.json({ ok: true });
}
