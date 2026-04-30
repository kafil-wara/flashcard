import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfUtcDay(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function formatDate(date: Date) {
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${date.getUTCFullYear()}-${month}-${day}`;
}

function computeStreak(
  rows: { date: Date; completedCount: number }[],
  today: Date,
) {
  const completedDays = new Set(
    rows
      .filter((row) => row.completedCount >= 5)
      .map((row) => formatDate(startOfUtcDay(row.date))),
  );

  let streak = 0;
  let cursor = startOfUtcDay(today);

  while (completedDays.has(formatDate(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }

  return streak;
}

export default async function Page() {
  const user = await requireUser();
  const today = new Date();
  const startWindow = startOfUtcDay(new Date(today.getTime() - 29 * DAY_MS));

  const [activity, totals, weakRows] = await Promise.all([
    db.dailyActivity.findMany({
      where: { userId: user.id, date: { gte: startWindow } },
      orderBy: { date: "asc" },
    }),
    db.cardAttempt.groupBy({
      by: ["result"],
      where: { userId: user.id },
      _count: { _all: true },
    }),
    db.cardAttempt.findMany({
      where: { userId: user.id, result: "WRONG" },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        card: {
          select: {
            category: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    }),
  ]);

  const totalAttempts = totals.reduce((sum, row) => sum + row._count._all, 0);
  const correctAttempts =
    totals.find((row) => row.result === "CORRECT")?._count._all ?? 0;
  const accuracy =
    totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;

  const streak = computeStreak(activity, today);

  const last7 = activity
    .slice(-7)
    .map((row) => ({
      label: formatDate(startOfUtcDay(row.date)),
      completed: row.completedCount,
      correct: row.correctCount,
    }));

  const weakCounts = new Map<string, { name: string; count: number }>();
  for (const attempt of weakRows) {
    const category = attempt.card.category;
    const entry = weakCounts.get(category.id);
    if (entry) {
      entry.count += 1;
    } else {
      weakCounts.set(category.id, { name: category.name, count: 1 });
    }
  }
  const weakCategories = Array.from(weakCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">Your stats</h1>
        <p className="text-sm text-slate-600">
          Last 30 days of activity, accuracy, and trouble spots.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Accuracy
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">
            {accuracy}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {correctAttempts} correct of {totalAttempts} attempts
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Daily streak
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">
            {streak} {streak === 1 ? "day" : "days"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Counts days with 5+ cards completed.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Sessions logged
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">
            {activity.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">days in last 30</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-semibold uppercase text-slate-500">
          Cards completed (last 7 logged days)
        </p>
        {last7.length ? (
          <ul className="mt-4 flex flex-col gap-2">
            {last7.map((row) => (
              <li
                key={row.label}
                className="flex items-center justify-between text-sm text-slate-700"
              >
                <span className="font-mono text-xs text-slate-500">
                  {row.label}
                </span>
                <span>
                  {row.completed} cards
                  <span className="ml-2 text-xs text-slate-500">
                    ({row.correct} correct)
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-slate-600">
            No sessions logged yet. Play a few cards and check back.
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-semibold uppercase text-slate-500">
          Weak categories
        </p>
        {weakCategories.length ? (
          <ul className="mt-4 flex flex-col gap-2">
            {weakCategories.map((row) => (
              <li
                key={row.name}
                className="flex items-center justify-between text-sm text-slate-700"
              >
                <span>{row.name}</span>
                <span className="text-xs text-slate-500">
                  {row.count} wrong
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-slate-600">
            No wrong answers recorded yet.
          </p>
        )}
      </div>
    </div>
  );
}
