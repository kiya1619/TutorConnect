"use client";

import { useRef, useState, useTransition } from "react";
import { createPayout, previewPayout } from "@/actions/finance";

type Preview = {
  sessions: {
    id: string;
    date: string;
    hours: string;
    status: string;
    tutorAmount: string;
    included: boolean;
    childName: string;
    subject: string;
  }[];
  totalHours: string;
  tutorAmount: string;
  includedCount: number;
};

export default function PayoutPreviewForm({ tutors, currency }: { tutors: { id: string; name: string }[]; currency: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function loadPreview() {
    const form = formRef.current;
    if (!form?.reportValidity()) return;
    const data = new FormData(form);
    setError("");
    startTransition(async () => {
      const result = await previewPayout(data);
      if ("error" in result) {
        setError(result.error ?? "Could not preview these sessions.");
        setPreview(null);
      } else {
        setPreview(result);
      }
    });
  }

  function clearPreview() {
    setPreview(null);
    setError("");
  }

  return (
    <form ref={formRef} action={createPayout} className="mt-5 space-y-4">
      <label>Tutor<select name="tutorId" required defaultValue="" onChange={clearPreview}><option value="" disabled>Select tutor</option>{tutors.map((tutor) => <option key={tutor.id} value={tutor.id}>{tutor.name}</option>)}</select></label>
      <div className="grid gap-4 sm:grid-cols-2"><label>From date<input name="fromDate" type="date" required onChange={clearPreview} /></label><label>To date<input name="toDate" type="date" required onChange={clearPreview} /></label></div>
      <button type="button" onClick={loadPreview} disabled={isPending} className="btn">{isPending ? "Loading sessions…" : "Preview sessions"}</button>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      {preview && <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900">Payout preview</h3><p className="mt-1 text-xs leading-5 text-slate-500">Approved sessions without an existing payout are included. Other sessions are shown for reference.</p></div><span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800">{preview.includedCount} included</span></div>
        {preview.sessions.length === 0 ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No sessions were logged for this tutor during the selected period.</p> : <div className="mt-4 max-h-64 overflow-auto rounded-xl border border-slate-200"><table className="w-full min-w-[520px] text-left text-sm"><thead className="sticky top-0 bg-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500"><tr><th className="px-3 py-2.5">Learner / subject</th><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Hours</th><th className="px-3 py-2.5">Tutor amount</th><th className="px-3 py-2.5">Payout</th></tr></thead><tbody className="divide-y divide-slate-100">{preview.sessions.map((session) => <tr key={session.id} className={session.included ? "" : "bg-slate-50/70 text-slate-500"}><td className="px-3 py-2.5"><p className="font-semibold">{session.childName}</p><p className="text-xs">{session.subject}</p></td><td className="whitespace-nowrap px-3 py-2.5">{session.date}</td><td className="px-3 py-2.5">{session.hours}</td><td className="whitespace-nowrap px-3 py-2.5 font-semibold">{currency} {session.tutorAmount}</td><td className="px-3 py-2.5 text-xs font-bold">{session.included ? "Included" : session.status === "APPROVED" ? "Already in a payout" : session.status}</td></tr>)}</tbody></table></div>}
        <div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Included hours</p><p className="mt-1 font-bold text-slate-900">{preview.totalHours}</p></div><div className="rounded-xl bg-teal-50 p-3"><p className="text-xs text-teal-700">Tutor payout</p><p className="mt-1 font-bold text-teal-900">{currency} {preview.tutorAmount}</p></div></div>
        {preview.includedCount > 0 ? <button type="submit" className="btn mt-4 w-full">Confirm and create payout</button> : <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-900">There are no approved unpaid sessions to include in this payout.</p>}
      </section>}
    </form>
  );
}
