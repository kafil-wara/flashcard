"use client";

import { useActionState } from "react";
import { signup, type AuthState } from "@/app/actions/auth";

const initialState: AuthState = {};

export default function SignupForm() {
  const [state, action, pending] = useActionState(signup, initialState);

  return (
    <form className="flex flex-col gap-4" action={action}>
      <label className="text-sm font-medium text-slate-700" htmlFor="email">
        Email
      </label>
      <input
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
      />
      <label className="text-sm font-medium text-slate-700" htmlFor="password">
        Password
      </label>
      <input
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
        id="password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
      />
      {state?.error ? (
        <p className="text-sm text-rose-600">{state.error}</p>
      ) : null}
      <button
        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        type="submit"
        disabled={pending}
      >
        {pending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}
