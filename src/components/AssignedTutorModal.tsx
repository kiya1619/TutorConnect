"use client";

import { useEffect, useState } from "react";

type TutorInfo = {
  name: string;
  email: string;
  phone: string | null;
  bio: string;
  area: string;
  subjects: string[];
  profilePicture: string | null;
  hourlyRate: string;
  education: { degree: string; institution: string; year: number }[];
};

export default function AssignedTutorModal({
  tutor,
  subject,
  childName,
  schedule,
  mode,
  currency,
}: {
  tutor: TutorInfo;
  subject: string;
  childName: string;
  schedule: string;
  mode: string;
  currency: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-800">View tutor <span aria-hidden="true">→</span></button>
      {open && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="assigned-tutor-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 to-teal-950 px-6 py-6 text-white sm:px-8">
            <div aria-hidden="true" className="absolute -right-12 -top-20 h-48 w-48 rounded-full border border-white/10" />
            <div className="relative flex items-start gap-4">
              {tutor.profilePicture ? <img src={`/api/tutor/profile-picture/${tutor.profilePicture}`} alt={`${tutor.name} profile`} className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-2 ring-white/20" /> : <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-300 text-xl font-bold text-slate-950">{tutor.name.trim().charAt(0).toUpperCase()}</span>}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-[.18em] text-teal-200">Assigned tutor</p>
                <h2 id="assigned-tutor-title" className="mt-1 truncate text-2xl font-bold">{tutor.name}</h2>
                <p className="mt-1 text-sm text-slate-300">{subject} for {childName}</p>
              </div>
              <button type="button" aria-label="Close tutor details" onClick={() => setOpen(false)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xl text-white hover:bg-white/20">×</button>
            </div>
          </div>
          <div className="space-y-5 p-6 sm:p-8">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Rate</p><p className="mt-1 font-bold text-slate-900">{currency} {tutor.hourlyRate}<span className="text-xs font-medium text-slate-500"> / hr</span></p></div>
              <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Lesson format</p><p className="mt-1 font-bold text-slate-900">{mode === "HOME" ? "At home" : "Online"}</p></div>
              <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Service area</p><p className="mt-1 font-bold text-slate-900">{tutor.area}</p></div>
            </div>
            <section><h3 className="text-sm font-bold text-slate-900">About the tutor</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{tutor.bio}</p></section>
            <section><h3 className="text-sm font-bold text-slate-900">Subjects</h3><div className="mt-2 flex flex-wrap gap-2">{tutor.subjects.map((item) => <span key={item} className="rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">{item}</span>)}</div></section>
            {tutor.education.length > 0 && <section><h3 className="text-sm font-bold text-slate-900">Education</h3><ul className="mt-2 space-y-2">{tutor.education.map((item) => <li key={`${item.institution}-${item.degree}-${item.year}`} className="rounded-xl border border-slate-100 px-4 py-3"><p className="text-sm font-semibold text-slate-800">{item.degree}</p><p className="mt-0.5 text-xs text-slate-500">{item.institution} · {item.year}</p></li>)}</ul></section>}
            <section className="grid gap-3 rounded-2xl border border-teal-100 bg-teal-50/50 p-4 sm:grid-cols-2"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Email</p><a href={`mailto:${tutor.email}`} className="mt-1 block break-all text-sm font-semibold text-teal-800 hover:underline">{tutor.email}</a></div>{tutor.phone && <div><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Phone</p><a href={`tel:${tutor.phone}`} className="mt-1 block text-sm font-semibold text-teal-800 hover:underline">{tutor.phone}</a></div>}</section>
            <section><h3 className="text-sm font-bold text-slate-900">Your requested schedule</h3><p className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">{schedule}</p></section>
          </div>
        </section>
      </div>}
    </>
  );
}
