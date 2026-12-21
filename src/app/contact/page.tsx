import Link from "next/link";
import { db } from "@/lib/db";

const contactEmail = "abdisaworkmail@gmail.com";
const contactPhone = "+251 977 062 008";

export default async function ContactPage() {
  const profile = await db.user.findUnique({
    where: { email: contactEmail },
    select: { name: true, tutor: { select: { profilePicture: true } } },
  });

  return (
    <div className="mx-auto max-w-6xl px-5 py-14 md:py-20">
      <section className="overflow-hidden rounded-[2rem] bg-slate-950 text-white shadow-xl">
        <div className="grid md:grid-cols-[1.1fr_.9fr]">
          <div className="p-8 sm:p-12 md:p-14">
            <p className="text-sm font-bold uppercase tracking-[.2em] text-teal-300">Contact</p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">We’re here to help.</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-slate-300">Have a question about TutorConnect, finding a tutor, or joining our tutor community? Get in touch directly.</p>
            <div className="mt-9 space-y-4">
              <a href={`tel:${contactPhone.replaceAll(" ", "")}`} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 hover:bg-white/10">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-300/15 text-xl text-teal-200" aria-hidden="true">☎</span>
                <span><span className="block text-sm text-slate-400">Call</span><span className="mt-1 block font-semibold">{contactPhone}</span></span>
              </a>
              <a href={`mailto:${contactEmail}`} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 hover:bg-white/10">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-300/15 text-xl text-teal-200" aria-hidden="true">✉</span>
                <span className="min-w-0"><span className="block text-sm text-slate-400">Email</span><span className="mt-1 block break-all font-semibold">{contactEmail}</span></span>
              </a>
            </div>
            <Link href="/" className="mt-8 inline-block font-semibold text-teal-200 hover:text-white">← Back to home</Link>
          </div>

          <div className="relative flex min-h-80 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-teal-800 to-slate-800 p-8 text-center sm:p-12">
            <div aria-hidden="true" className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />
            <div aria-hidden="true" className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full border border-white/10" />
            <div className="relative">
              {profile?.tutor?.profilePicture ? (
                <img src={`/api/tutor/profile-picture/${profile.tutor.profilePicture}`} alt={`${profile.name} profile`} className="mx-auto h-36 w-36 rounded-full border-4 border-white/30 object-cover shadow-2xl" />
              ) : (
                <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-full border-4 border-white/30 bg-white/10 text-5xl font-bold text-white shadow-2xl">{profile?.name?.charAt(0).toUpperCase() || "A"}</div>
              )}
              <p className="mt-6 text-sm font-semibold uppercase tracking-[.18em] text-teal-200">Your contact</p>
              <h2 className="mt-2 text-2xl font-bold">{profile?.name || "Abdi Sa Work"}</h2>
              <p className="mt-2 text-slate-200">TutorConnect</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
