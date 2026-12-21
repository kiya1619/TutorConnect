import Link from "next/link";
import { db } from "@/lib/db";

export default async function HomePage() {
  const tutors = await db.tutor.findMany({
    where: { status: "APPROVED", user: { role: "TUTOR", status: "ACTIVE" } },
    select: {
      profilePicture: true,
      subjects: true,
      area: true,
      hourlyRate: true,
      ratingAverage: true,
      ratingCount: true,
      user: { select: { id: true, name: true } },
    },
    orderBy: [{ ratingAverage: "desc" }, { ratingCount: "desc" }, { user: { name: "asc" } }],
    take: 6,
  });
  const currency = process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="overflow-hidden">
      <section className="relative isolate bg-slate-950 text-white">
        <div aria-hidden="true" className="absolute -right-40 -top-44 -z-10 h-[34rem] w-[34rem] rounded-full bg-teal-500/20 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-56 left-1/4 -z-10 h-[30rem] w-[30rem] rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-[1.15fr_.85fr] md:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-teal-100">
              <span className="h-2 w-2 rounded-full bg-teal-300" /> Learning support that fits your family
            </span>
            <h1 className="mt-7 max-w-3xl text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              Help your child <span className="text-teal-300">feel confident</span> in every subject.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
              Find a qualified tutor for thoughtful one-to-one lessons at home or online. Set your child’s needs, then let our team help make the right match.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/register/parent" className="rounded-xl bg-teal-400 px-6 py-4 font-bold text-slate-950 hover:bg-teal-300">Find a tutor <span aria-hidden="true">→</span></Link>
              <Link href="/register/tutor" className="rounded-xl border border-white/20 px-6 py-4 font-semibold text-white hover:bg-white/10">Teach with us</Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-slate-300">
              <span><b className="text-white">Reviewed</b> tutor applications</span>
              <span><b className="text-white">Home or online</b> lessons</span>
              <span><b className="text-white">One place</b> to manage learning</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -inset-3 rotate-3 rounded-[2rem] bg-gradient-to-br from-teal-300/30 to-cyan-400/5" />
            <div className="relative rounded-[1.7rem] border border-white/10 bg-slate-900/90 p-6 shadow-2xl sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div><p className="text-sm font-semibold text-teal-300">A simple path forward</p><h2 className="mt-2 text-2xl font-bold">From request to progress</h2></div>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-400/15 text-2xl text-teal-200" aria-hidden="true">✦</span>
              </div>
              <div className="mt-8 space-y-2">
                {[
                  ["01", "Tell us what your child needs", "Choose a subject, schedule and lesson format."],
                  ["02", "We find a suitable tutor", "Our team reviews tutors and makes an assignment."],
                  ["03", "Keep learning on track", "Manage sessions and progress from your dashboard."],
                ].map(([number, title, description]) => (
                  <div key={number} className="flex gap-4 rounded-2xl p-4 transition hover:bg-white/5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-300/10 text-sm font-bold text-teal-200">{number}</span>
                    <div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-400">{description}</p></div>
                  </div>
                ))}
              </div>
              <Link href="/register/parent" className="mt-5 flex items-center justify-center rounded-xl bg-white px-5 py-3.5 font-bold text-slate-900 hover:bg-teal-50">Start with your family <span className="ml-2" aria-hidden="true">→</span></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 md:py-24">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-sm font-bold uppercase tracking-[.18em] text-teal-700">Meet the educators</p><h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Tutors ready to help</h2><p className="mt-3 max-w-xl text-slate-600">Explore a few of our approved tutors and the subjects they teach.</p></div>
          <Link href="/register/parent" className="font-bold text-teal-800 hover:text-teal-950">Request a tutor <span aria-hidden="true">→</span></Link>
        </div>
        {tutors.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">New approved tutor profiles will appear here soon.</div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tutors.map((tutor) => (
              <article key={tutor.user.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex items-center gap-4">
                  {tutor.profilePicture ? <img src={`/api/tutor/profile-picture/${tutor.profilePicture}`} alt={`${tutor.user.name} profile`} className="h-16 w-16 rounded-2xl object-cover" /> : <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-xl font-bold text-teal-800">{tutor.user.name.charAt(0).toUpperCase()}</span>}
                  <div className="min-w-0"><h3 className="truncate text-lg font-bold text-slate-900">{tutor.user.name}</h3><p className="mt-1 truncate text-sm text-slate-500">{tutor.area}</p></div>
                  <div className="ml-auto text-right"><p className="font-bold text-amber-600">★ {tutor.ratingAverage.toFixed(1)}</p><p className="mt-1 text-xs text-slate-500">{tutor.ratingCount} ratings</p></div>
                </div>
                <div className="mt-5 flex min-h-8 flex-wrap gap-2">{tutor.subjects.slice(0, 4).map((subject) => <span key={subject} className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">{subject}</span>)}</div>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><p className="text-sm text-slate-500">Hourly rate</p><p className="font-bold text-slate-900">{currency} {tutor.hourlyRate.toFixed(2)} <span className="font-normal text-slate-500">/ hr</span></p></div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 md:grid-cols-3 md:py-20">
          {[
            ["01", "A careful match", "Tell us about the subject and schedule. Our team reviews tutor applications before assigning a match."],
            ["02", "Learning that fits", "Choose home or online lessons and a schedule that works for your family."],
            ["03", "Progress in one place", "Keep requests, contracts and session records together in your family dashboard."],
          ].map(([number, title, description]) => <article key={number} className="border-l-2 border-teal-400 pl-5"><p className="text-sm font-bold text-teal-700">{number}</p><h3 className="mt-3 text-xl font-bold text-slate-900">{title}</h3><p className="mt-3 leading-7 text-slate-600">{description}</p></article>)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 md:py-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[2rem] bg-teal-900 px-7 py-10 text-white sm:px-12 md:flex-row md:items-center">
          <div><p className="text-sm font-bold uppercase tracking-[.18em] text-teal-200">Ready when you are</p><h2 className="mt-3 text-3xl font-bold">Make the next lesson count.</h2><p className="mt-3 max-w-xl leading-7 text-teal-50/80">Create a family account and tell us what kind of support your child needs.</p></div>
          <Link href="/register/parent" className="shrink-0 rounded-xl bg-white px-6 py-4 font-bold text-teal-900 hover:bg-teal-50">Get started <span aria-hidden="true">→</span></Link>
        </div>
      </section>
    </div>
  );
}
