import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";

const contactEmail = "abdisaworkmail@gmail.com";
const contactPhone = "+251 977 062 008";

export default async function ContactPage() {
  const profile = await db.user.findUnique({
    where: { email: contactEmail },
    select: { name: true },
  });
  const displayName = profile?.name || "Abdisa";

  return (
    <main className="relative isolate overflow-hidden bg-[#f7faf9]">
      <div aria-hidden="true" className="pointer-events-none absolute -right-48 -top-44 -z-10 h-[36rem] w-[36rem] rounded-full bg-cyan-200/60 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-48 top-[32rem] -z-10 h-[34rem] w-[34rem] rounded-full bg-teal-100/80 blur-3xl" />

      <div className="mx-auto max-w-7xl px-5 pb-16 pt-10 sm:pt-16 lg:pb-24">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-teal-800">
            <span aria-hidden="true">←</span> Back to አስተማሪ ለልጄ
          </Link>
          <span className="hidden items-center gap-2 rounded-full border border-teal-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-teal-800 shadow-sm sm:inline-flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Here to help
          </span>
        </div>

        <section className="relative overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-[0_30px_90px_-40px_rgba(15,46,48,.32)] lg:rounded-[2.5rem]">
          <div className="grid lg:min-h-[610px] lg:grid-cols-[1.02fr_.98fr]">
            <div className="relative z-10 flex flex-col justify-center px-7 py-10 sm:px-12 sm:py-14 lg:px-16 lg:py-16">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-teal-100 bg-teal-50 px-3.5 py-2 text-xs font-bold uppercase tracking-[.14em] text-teal-800">
                <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 10h14M10 3v14" strokeLinecap="round" /></svg>
                Contact us
              </div>
              <h1 className="mt-6 max-w-xl text-4xl font-bold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                Let’s make learning <span className="text-teal-700">feel possible.</span>
              </h1>
              <p className="mt-6 max-w-lg text-base leading-8 text-slate-600 sm:text-lg">
                Questions about finding a tutor, joining አስተማሪ ለልጄ, or getting started? I’d be happy to hear from you.
              </p>

              <div className="mt-9 grid gap-3 sm:grid-cols-2">
                <a href={`tel:${contactPhone.replaceAll(" ", "")}`} className="group flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800 transition group-hover:bg-teal-700 group-hover:text-white">
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.77.62 2.61a2 2 0 0 1-.45 2.11L8 9.72a16 16 0 0 0 6 6l1.28-1.28a2 2 0 0 1 2.11-.45c.84.29 1.71.5 2.61.62A2 2 0 0 1 22 16.92Z" /></svg>
                  </span>
                  <span className="min-w-0"><span className="block text-xs font-medium text-slate-500">Call</span><span className="mt-1 block truncate text-sm font-bold text-slate-900">{contactPhone}</span></span>
                </a>
                <a href={`mailto:${contactEmail}`} className="group flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800 transition group-hover:bg-teal-700 group-hover:text-white">
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
                  </span>
                  <span className="min-w-0"><span className="block text-xs font-medium text-slate-500">Email</span><span className="mt-1 block truncate text-sm font-bold text-slate-900">{contactEmail}</span></span>
                </a>
              </div>

              <div className="mt-8 flex items-center gap-3 border-t border-slate-100 pt-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="m4 10 4 4 8-8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <p className="text-sm text-slate-600">Direct contact with the person behind አስተማሪ ለልጄ.</p>
              </div>
            </div>

            <div className="relative flex min-h-[390px] flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-teal-950 to-slate-900 px-6 py-12 text-center text-white sm:min-h-[460px] lg:min-h-full">
              <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-[19rem] w-[19rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[.07]" />
              <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-[14rem] w-[14rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[.08]" />
              <div aria-hidden="true" className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl" />
              <div aria-hidden="true" className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl" />
              <div className="relative">
                <div aria-hidden="true" className="contact-profile-ring absolute -inset-3 rounded-full border border-dashed border-teal-200/60" />
                <div className="contact-profile-float relative rounded-full p-1.5 shadow-[0_20px_70px_rgba(20,184,166,.25)]">
                  <Image
                    src="/kiya.jpeg"
                    alt={`${displayName}, አስተማሪ ለልጄ contact`}
                    width={156}
                    height={156}
                    priority
                    className="h-36 w-36 rounded-full border-4 border-white/90 object-cover object-[center_28%] sm:h-40 sm:w-40"
                  />
                </div>
                <span aria-hidden="true" className="absolute bottom-2 right-1 flex h-9 w-9 items-center justify-center rounded-full border-4 border-slate-900 bg-emerald-400 text-sm font-bold text-emerald-950">✓</span>
              </div>
              <div className="relative mt-7">
                <p className="text-xs font-bold uppercase tracking-[.2em] text-teal-200">Your point of contact</p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight">{displayName}</h2>
                <p className="mt-2 text-sm text-slate-300">Founder · አስተማሪ ለልጄ</p>
                <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 backdrop-blur">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.9)]" /> Here to help you get started
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 text-center text-xs text-slate-500 sm:flex-row sm:text-left">
          <p>We’ll get back to you as soon as we can.</p>
          <p>Supporting families and tutors, one connection at a time.</p>
        </div>
      </div>
    </main>
  );
}
