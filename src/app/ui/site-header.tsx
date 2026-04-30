import Link from "next/link";
import { getSessionUser } from "@/lib/session";
import { logout } from "@/app/actions/auth";

export default async function SiteHeader() {
  const user = await getSessionUser();

  return (
    <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
        <Link className="text-lg font-semibold tracking-tight" href="/">
          Flashcards
        </Link>
        <nav className="flex items-center gap-4 text-sm text-slate-600">
          <Link className="hover:text-slate-900" href="/">
            Home
          </Link>
          {user ? (
            <>
              <Link className="hover:text-slate-900" href="/dashboard">
                Dashboard
              </Link>
              <Link className="hover:text-slate-900" href="/play">
                Play
              </Link>
              <Link className="hover:text-slate-900" href="/stats">
                Stats
              </Link>
              <span className="text-xs text-slate-400">{user.email}</span>
              <form action={logout}>
                <button
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:text-slate-900"
                  type="submit"
                >
                  Logout
                </button>
              </form>
            </>
          ) : (
            <>
              <Link className="hover:text-slate-900" href="/login">
                Login
              </Link>
              <Link
                className="rounded-full bg-slate-900 px-3 py-1 text-xs text-white hover:bg-slate-800"
                href="/signup"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
