import Link from "next/link";
import SignupForm from "./signup-form";

export default function Page() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">Create account</h1>
        <p className="text-sm text-slate-600">
          Start tracking your flashcard progress.
        </p>
      </div>
      <SignupForm />
      <p className="text-sm text-slate-600">
        Already have an account?{" "}
        <Link className="text-slate-900 hover:underline" href="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
}
