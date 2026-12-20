import Link from "next/link";
import { registerParent } from "@/actions/parent-register";
import SubmitButton from "@/components/SubmitButton";

export default async function ParentRegistration({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">

      <div className="mb-8">
        <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
          Parent registration
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Find the right tutor for your child
        </h1>

        <p className="mt-3 text-slate-500">
          Create your account, add your children
          and request a qualified tutor.
        </p>
      </div>

      {params.error && (
        <div className="alert-error mb-6">
          {params.error}
        </div>
      )}

      <form
        action={registerParent}
        className="space-y-6"
      >

        <section className="card">
          <h2 className="mb-6 text-xl font-bold">
            Personal information
          </h2>

          <div className="grid gap-5 md:grid-cols-2">

            <label>
              Full name
              <input
                name="name"
                maxLength={100}
                placeholder="Your full name"
                autoComplete="name"
                required
              />
            </label>

            <label>
              Phone number
              <input
                name="phone"
                type="tel"
                maxLength={25}
                placeholder="+251..."
                autoComplete="tel"
                required
              />
            </label>

            <label className="md:col-span-2">
              Email address
              <input
                name="email"
                type="email"
                maxLength={254}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                name="password"
                minLength={10}
                maxLength={72}
                placeholder="Minimum 10 characters"
                autoComplete="new-password"
                required
              />
            </label>

            <label>
              Confirm password
              <input
                type="password"
                name="confirmPassword"
                minLength={10}
                maxLength={72}
                autoComplete="new-password"
                required
              />
            </label>
          </div>
        </section>

        <section className="card">

          <h2 className="mb-6 text-xl font-bold">
            Home location
          </h2>

          <div className="space-y-5">
            <label>
              City
              <input
                name="city"
                placeholder="Addis Ababa"
                maxLength={100}
                required
              />
            </label>

            <label>
              Address / Neighborhood
              <textarea
                name="address"
                rows={3}
                maxLength={300}
                placeholder="Your neighborhood and residential address"
                required
              />
            </label>

            <div className="grid gap-5 md:grid-cols-2">
              <label>
                Latitude (optional)
                <input
                  name="latitude"
                  type="number"
                  min="-90"
                  max="90"
                  step="0.000001"
                />
              </label>

              <label>
                Longitude (optional)
                <input
                  name="longitude"
                  type="number"
                  min="-180"
                  max="180"
                  step="0.000001"
                />
              </label>
            </div>
          </div>
        </section>

        <SubmitButton label="Create parent account" />

        <p className="text-center text-sm text-slate-500">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-teal-700"
          >
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
