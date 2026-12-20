import Link from "next/link";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-8">

      <section className="hero grid items-center gap-10 rounded-3xl px-7 py-14 text-white md:grid-cols-2 md:px-16 md:py-24">

        <div>
          <span className="inline-block rounded-full bg-white/15 px-4 py-2 text-sm">
            Personalized education, made simple
          </span>

          <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight md:text-6xl">
            Find the right tutor for your child.
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-8 text-teal-50">
            Connect with reviewed tutors for personalized
            home and online lessons.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">

            <Link
              href="/register/parent"
              className="rounded-xl bg-white px-6 py-4 font-semibold text-teal-800 hover:bg-teal-50"
            >
              Find a tutor →
            </Link>

            <Link
              href="/register/tutor"
              className="rounded-xl border border-white/50 px-6 py-4 font-semibold hover:bg-white/10"
            >
              Become a tutor
            </Link>

          </div>
        </div>

        <div className="rounded-3xl bg-white/10 p-5">
          <div className="rounded-2xl bg-white p-7 text-slate-800">

            <h2 className="text-2xl font-bold">
              How it works
            </h2>

            <div className="mt-7 space-y-6">
              {[
                [
                  "01",
                  "Create a parent account",
                  "Add your children's learning profiles.",
                ],
                [
                  "02",
                  "Request a tutor",
                  "Choose the subject, schedule and budget.",
                ],
                [
                  "03",
                  "Meet your tutor",
                  "Our team assigns an approved tutor.",
                ],
              ].map(([number, title, description]) => (
                <div
                  key={number}
                  className="flex items-start gap-4"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 font-bold text-teal-700">
                    {number}
                  </div>

                  <div>
                    <p className="font-semibold">
                      {title}
                    </p>

                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <Link
              href="/register/parent"
              className="btn mt-8 w-full"
            >
              Register as a parent
            </Link>

          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-5 md:grid-cols-3">

        {[
          [
            "Reviewed tutors",
            "Our administrators review tutor qualifications before approval.",
          ],
          [
            "Flexible learning",
            "Request home or online lessons according to your schedule.",
          ],
          [
            "One family dashboard",
            "Manage multiple children and tutoring requests in one account.",
          ],
        ].map(([title, description]) => (
          <article key={title} className="card">

            <h3 className="text-lg font-bold">
              {title}
            </h3>

            <p className="mt-3 leading-7 text-slate-500">
              {description}
            </p>

          </article>
        ))}

      </section>
    </div>
  );
}
