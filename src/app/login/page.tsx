import Link from "next/link";
import { login } from "@/actions/auth";
import SubmitButton from "@/components/SubmitButton";
import DismissibleNotice from "@/components/DismissibleNotice";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    loginError?: string;
    reason?: string;
    registered?: string;
    parentRegistered?: string;
  }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto min-h-[calc(100vh-5rem)] max-w-7xl px-5 py-10 lg:py-16">
      <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative overflow-hidden bg-slate-950 px-8 py-10 text-white sm:px-12 sm:py-14 lg:px-16 lg:py-20">
          <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" />

          <div className="relative">
            <Link
              href="/"
              className="inline-flex items-center gap-3"
            >
              <img
                src="/logo.png"
                alt="አስተማሪ ለልጄ"
                width={44}
                height={44}
                className="h-11 w-11 rounded-xl object-contain"
              />

              <span className="text-xl font-bold tracking-tight">
                አስተማሪ <span className="text-teal-300">ለልጄ</span>
              </span>
            </Link>

            <div className="mt-16 max-w-lg lg:mt-24">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-teal-300">
                Learning, connected
              </p>

              <h2 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">
                A clearer path to better learning.
              </h2>

              <p className="mt-6 max-w-md text-lg leading-8 text-slate-300">
                Manage tutoring requests, sessions, contracts, and progress
                from one secure workspace.
              </p>
            </div>

            <div className="mt-14 grid gap-4 text-sm text-slate-300 sm:grid-cols-3 lg:mt-20">
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="font-semibold text-white">For families</p>
                <p className="mt-1">Request and manage tutors.</p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="font-semibold text-white">For tutors</p>
                <p className="mt-1">Track contracts and sessions.</p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="font-semibold text-white">For admins</p>
                <p className="mt-1">Review and oversee activity.</p>
              </div>
            </div>
          </div>
        </section>
        <section className="flex items-center px-7 py-10 sm:px-12 sm:py-14 lg:px-16">
          <div className="w-full">
            <div className="mb-8">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">
                Secure access
              </p>

              <h1 className="mt-3 text-3xl font-bold text-slate-950">
                Welcome back
              </h1>

              <p className="mt-3 text-slate-500">
                Sign in to continue to your አስተማሪ ለልጄ workspace.
              </p>
            </div>

            {params.loginError && (
              <div className="alert-error mb-5 text-sm">
                {params.loginError === "locked"
                  ? "Your account is locked. Please contact the administrator for assistance."
                  : "Incorrect credentials or unavailable account."}
              </div>
            )}

            {params.reason === "timeout" && (
              <DismissibleNotice message="You were signed out because your session was inactive for too long. Please sign in again to continue." />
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
                  placeholder="Enter your password"
                  required
                />
              </label>

              <SubmitButton label="Sign in" />
            </form>

            <div className="mt-7 border-t border-slate-200 pt-5 text-center text-sm text-slate-500">
              New to አስተማሪ ለልጄ?{" "}
              <Link
                href="/register/parent"
                className="font-semibold text-teal-700 hover:text-teal-900"
              >
                Register as a parent
              </Link>
              {" · "}
              <Link
                href="/register/tutor"
                className="font-semibold text-teal-700 hover:text-teal-900"
              >
                Register as a tutor
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
