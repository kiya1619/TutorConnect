import Link from "next/link";
import { login } from "@/actions/auth";
import SubmitButton from "@/components/SubmitButton";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    registered?: string;
    parentRegistered?: string;
  }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <div className="card">

        <div className="mb-7 text-center">
          <h1 className="text-3xl font-bold">
            Welcome back
          </h1>

          <p className="mt-2 text-slate-500">
            Sign in to your TutorConnect account.
          </p>
        </div>

        {params.error && (
          <div className="alert-error mb-5 text-sm">
            Incorrect credentials or unavailable account.
          </div>
        )}

        {params.registered && (
          <div className="alert-success mb-5 text-sm">
            Tutor registration successful.
            Sign in to check your application.
          </div>
        )}

        {params.parentRegistered && (
          <div className="alert-success mb-5 text-sm">
            Parent registration successful.
            Sign in to add your children.
          </div>
        )}

        <form action={login} className="space-y-5">

          <label>
            Email address

            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>

          <label>
            Password

            <input
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Your password"
              maxLength={72}
              required
            />
          </label>

          <SubmitButton label="Sign in" />

        </form>

        <div className="mt-7 border-t border-slate-200 pt-6">

          <p className="mb-4 text-center text-sm text-slate-500">
            Don't have an account?
          </p>

          <div className="grid gap-3">

            <Link
              href="/register/parent"
              className="btn"
            >
              Register as a parent
            </Link>

            <Link
              href="/register/tutor"
              className="btn btn-secondary"
            >
              Register as a tutor
            </Link>

          </div>
        </div>

      </div>
    </div>
  );
}
