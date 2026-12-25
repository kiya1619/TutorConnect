"use client";

import { useRef, useState, useTransition } from "react";
import { approveSessionRange, previewSessionRange } from "@/actions/session-review";
import PdfExportButton from "@/components/PdfExportButton";

type SessionRangePreview = {
  sessions: {
    id: string;
    contractId: string;
    date: string;
    tutor: string;
    parent: string;
    child: string;
    subject: string;
    hours: string;
    billed: string;
    tutorAmount: string;
    adminAmount: string;
  }[];
  totalHours: string;
  totalBilled: string;
  tutorAmount: string;
  adminAmount: string;
  fromDate: string;
  toDate: string;
};

export default function SessionRangeApprovalPanel({
  tutors,
  currency,
}: {
  tutors: { id: string; name: string }[];
  currency: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<SessionRangePreview | null>(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const familyReports = preview
    ? [...new Map(preview.sessions.map((session) => [session.contractId, session])).values()]
    : [];

  function loadPreview() {
    const form = formRef.current;
    if (!form?.reportValidity()) return;
    setError("");
    const data = new FormData(form);
    startTransition(async () => {
      const result = await previewSessionRange(data);
      if ("error" in result) {
        setError(result.error ?? "Could not preview this date range.");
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
    <form ref={formRef} action={approveSessionRange} className="card mb-7 space-y-5 border border-teal-100">
      <div>
        <h2 className="text-xl font-bold text-slate-950">Approve logs by date range</h2>
        <p className="mt-1 text-sm text-slate-600">Preview submitted logs and calculated amounts, then approve the selected range together.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <label>From date<input name="fromDate" type="date" required onChange={clearPreview} /></label>
        <label>To date<input name="toDate" type="date" required onChange={clearPreview} /></label>
        <label>Tutor (optional)<select name="tutorId" defaultValue="" onChange={clearPreview}><option value="">All tutors</option>{tutors.map((tutor) => <option key={tutor.id} value={tutor.id}>{tutor.name}</option>)}</select></label>
      </div>
      <button type="button" onClick={loadPreview} disabled={isPending} className="btn btn-secondary">
        {isPending ? "Loading preview…" : "Preview submitted logs"}
      </button>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      {preview && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          {preview.sessions.length === 0 ? (
            <p className="text-sm text-slate-600">No eligible submitted logs were found in this date range.</p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-3">Date</th><th className="px-3 py-3">Tutor</th><th className="px-3 py-3">Learner / subject</th><th className="px-3 py-3 text-right">Hours</th><th className="px-3 py-3 text-right">Parent charge</th><th className="px-3 py-3 text-right">Tutor amount</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">{preview.sessions.map((session) => <tr key={session.id}><td className="whitespace-nowrap px-3 py-3">{session.date}</td><td className="px-3 py-3">{session.tutor}</td><td className="px-3 py-3"><p className="font-semibold">{session.child}</p><p className="text-xs text-slate-500">{session.subject}</p></td><td className="px-3 py-3 text-right tabular-nums">{session.hours}</td><td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{currency} {session.billed}</td><td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums">{currency} {session.tutorAmount}</td></tr>)}</tbody>
                </table>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-white p-3"><p className="text-xs text-slate-500">Sessions / hours</p><p className="mt-1 font-bold">{preview.sessions.length} / {preview.totalHours}</p></div>
                <div className="rounded-xl bg-white p-3"><p className="text-xs text-slate-500">Total parent charge</p><p className="mt-1 font-bold">{currency} {preview.totalBilled}</p></div>
                <div className="rounded-xl bg-teal-50 p-3"><p className="text-xs text-teal-700">Tutor earnings</p><p className="mt-1 font-bold text-teal-900">{currency} {preview.tutorAmount}</p></div>
                <div className="rounded-xl bg-white p-3"><p className="text-xs text-slate-500">Admin commission</p><p className="mt-1 font-bold">{currency} {preview.adminAmount}</p></div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-semibold text-slate-900">Family review PDFs</h3>
                <p className="mt-1 text-xs text-slate-500">Each PDF includes only one family’s learner and session logs.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {familyReports.map((session) => {
                    const query = new URLSearchParams({
                      fromDate: preview.fromDate,
                      toDate: preview.toDate,
                      contractId: session.contractId,
                      status: "SUBMITTED",
                    });
                    return <PdfExportButton key={session.contractId} href={`/api/admin/session-report?${query.toString()}`}>PDF for {session.parent} · {session.child}</PdfExportButton>;
                  })}
                </div>
              </div>
              <label className="flex items-start gap-3 text-sm text-slate-700"><input type="checkbox" name="confirmed" value="yes" required className="!m-0 !mt-1 !h-4 !w-4 accent-teal-700" /><span>I reviewed these logs and the calculated amounts. Approve all eligible logs in this date range.</span></label>
              <button type="submit" className="btn w-full sm:w-auto">Approve {preview.sessions.length} logs and amounts</button>
            </>
          )}
        </section>
      )}
    </form>
  );
}
