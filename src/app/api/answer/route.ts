import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { classifyAnswer } from "@/lib/answer";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body.cardId !== "string") {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const attemptNumber = Math.max(1, Number(body.attemptNumber) || 1);
  const allowedTries = Math.max(2, Number(body.allowedTries) || 2);
  const answerText = typeof body.answer === "string" ? body.answer : "";

  const card = await db.card.findUnique({
    where: { id: body.cardId },
    select: {
      id: true,
      answer: true,
      answers: { select: { answer: true } },
    },
  });

  if (!card) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  const answerPool = [
    card.answer,
    ...card.answers.map((row) => row.answer),
  ];
  const result = classifyAnswer(answerText, answerPool);

  // Close grants +2 tries once per card.
  const nextAllowedTries =
    result === "close" && allowedTries <= 2
      ? Math.max(allowedTries, attemptNumber + 2)
      : allowedTries;
  // End the card on the final try for wrong or close.
  const done = result === "correct" || attemptNumber >= nextAllowedTries;

  await db.cardAttempt.create({
    data: {
      userId: user.id,
      cardId: card.id,
      attemptNumber,
      result:
        result === "correct"
          ? "CORRECT"
          : result === "close"
            ? "CLOSE"
            : "WRONG",
      answerText,
    },
  });

  return NextResponse.json({
    result,
    done,
    attemptNumber,
    allowedTries: nextAllowedTries,
    correctAnswer: card.answer,
  });
}
