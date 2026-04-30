import Link from "next/link";
import LoginForm from "./login-form";

export default function Page() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">Welcome back</h1>
        <p className="text-sm text-slate-600">
          Sign in to continue your study session.
        </p>
      </div>
      <LoginForm />
      <p className="text-sm text-slate-600">
        New here?{" "}
        <Link className="text-slate-900 hover:underline" href="/signup">
          Create an account
        </Link>
      </p>
    </div>
  );
}
