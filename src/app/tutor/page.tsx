import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import StatusBadge from "@/components/StatusBadge";
import TutorStatusToast from "@/components/TutorStatusToast";
import TutorProfilePictureUpload from "@/components/TutorProfilePictureUpload";

export default async function TutorDashboard({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const user = await requireRole("TUTOR");
  const params = await searchParams;
  const tutor = await db.tutor.findUnique({
    where: { userId: user.id },
    include: { education: { orderBy: { year: "desc" } } },
  });

  if (!tutor) notFound();

  const currency = process.env.DEFAULT_CURRENCY || "USD";
  const initials = user.name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:py-12">
      <TutorStatusToast status={tutor.status} reason={tutor.rejectReason} statusKey={`${tutor.userId}:${tutor.status}`} />

      {params.error === "picture" && <div className="alert-error mb-6">We couldn’t save that photo. Choose a JPG or PNG image and try again.</div>}

      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[.18em] text-teal-700">Tutor workspace</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">My profile</h1>
          <p className="mt-2 text-slate-600">Your teaching profile and account details in one place.</p>
        </div>
        <StatusBadge status={tutor.status} />
      </div>

      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-6 text-white shadow-xl sm:p-9">
        <div aria-hidden="true" className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute -bottom-44 right-1/4 h-72 w-72 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-sm font-semibold text-teal-200">Welcome back</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{user.name}</h2>
            <p className="mt-3 max-w-xl leading-7 text-slate-300">Your profile is how families get to know your teaching style, expertise, and availability.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {tutor.subjects.map((subject) => <span key={subject} className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-sm font-medium text-teal-50">{subject}</span>)}
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
            {tutor.profilePicture ? (
              <img src={`/api/tutor/profile-picture/${tutor.profilePicture}`} alt={`${user.name} profile`} className="h-20 w-20 rounded-2xl object-cover ring-2 ring-white/20" />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-teal-400 text-2xl font-bold text-slate-950 ring-2 ring-white/20">{initials}</span>
            )}
            <div><p className="font-semibold">Profile visibility</p><p className="mt-1 text-sm text-slate-300">{tutor.status === "APPROVED" ? "Visible to families" : "Shown after approval"}</p><div className="mt-2"><StatusBadge status={tutor.status} /></div></div>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <TutorProfilePictureUpload currentPicture={tutor.profilePicture} name={user.name} />
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Hourly rate</p><p className="mt-2 text-2xl font-bold text-slate-950">{currency} {tutor.hourlyRate.toFixed(2)}</p><p className="mt-1 text-sm text-slate-500">per hour</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Subjects</p><p className="mt-2 text-2xl font-bold text-slate-950">{tutor.subjects.length}</p><p className="mt-1 text-sm text-slate-500">teaching areas</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Service area</p><p className="mt-2 truncate text-xl font-bold text-slate-950" title={tutor.area}>{tutor.area}</p><p className="mt-1 text-sm text-slate-500">lesson location</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Education</p><p className="mt-2 text-2xl font-bold text-slate-950">{tutor.education.length}</p><p className="mt-1 text-sm text-slate-500">qualifications listed</p></article>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_.85fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="flex items-start justify-between gap-4"><div><p className="text-sm font-semibold text-teal-700">About your teaching</p><h2 className="mt-1 text-xl font-bold text-slate-950">Profile introduction</h2></div><span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-lg text-teal-800">✦</span></div>
          <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-slate-600">{tutor.bio}</p>
          <div className="mt-6 border-t border-slate-100 pt-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Subjects taught</p><div className="mt-3 flex flex-wrap gap-2">{tutor.subjects.map((subject) => <span key={subject} className="rounded-full bg-teal-50 px-3 py-1.5 text-sm font-semibold text-teal-800">{subject}</span>)}</div></div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <p className="text-sm font-semibold text-teal-700">Your information</p><h2 className="mt-1 text-xl font-bold text-slate-950">Contact details</h2>
          <dl className="mt-5 space-y-4">
            <div className="rounded-2xl bg-slate-50 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Email</dt><dd className="mt-1 break-all font-semibold text-slate-900">{user.email}</dd></div>
            <div className="rounded-2xl bg-slate-50 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Phone</dt><dd className="mt-1 font-semibold text-slate-900">{user.phone}</dd></div>
            <div className="rounded-2xl bg-slate-50 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Service area</dt><dd className="mt-1 font-semibold text-slate-900">{tutor.area}</dd></div>
          </dl>
        </section>
      </div>

      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-semibold text-teal-700">Academic background</p><h2 className="mt-1 text-xl font-bold text-slate-950">Education and qualifications</h2></div><span className="text-sm text-slate-500">{tutor.education.length} listed</span></div>
        {tutor.education.length ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {tutor.education.map((item) => <article key={item.id} className="flex gap-4 rounded-2xl bg-slate-50 p-4"><span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-teal-800 shadow-sm">✦</span><div><h3 className="font-bold text-slate-900">{item.degree}</h3><p className="mt-1 text-sm text-slate-600">{item.institution}</p><p className="mt-2 text-xs font-semibold text-slate-500">Graduated {item.year}</p></div></article>)}
          </div>
        ) : <p className="mt-5 rounded-2xl bg-slate-50 p-5 text-sm text-slate-500">No qualifications have been added yet.</p>}
      </section>
    </div>
  );
}
