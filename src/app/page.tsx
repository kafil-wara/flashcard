import Link from "next/link";
import { getSessionUser } from "@/lib/session";

export default async function Home() {
  const user = await getSessionUser();

  return (
    <div className="flex-1">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
          <div className="flex flex-col gap-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              Flashcards MVP
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Focused language practice in short, repeatable sessions.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-slate-600">
              Pick a deck, answer prompts, and rate difficulty to drive the
              next review. Track your streaks and weak categories as you go.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              className="rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800"
              href={user ? "/dashboard" : "/login"}
            >
              Start studying
            </Link>
            {!user ? (
              <Link
                className="rounded-full border border-slate-200 px-5 py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
                href="/signup"
              >
                Create account
              </Link>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
