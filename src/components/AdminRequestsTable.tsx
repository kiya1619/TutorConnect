"use client";

import { useMemo, useState } from "react";
import AssignmentForm from "@/components/AssignmentForm";

type RequestRow = {
  id: string;
  subject: string;
  status: "OPEN" | "ASSIGNED" | "CLOSED";
  assignedTutorName: string | null;
  mode: "HOME" | "ONLINE";
  childName: string;
  childAge: number;
  childGrade: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  city: string;
  address: string;
  schedule: string;
  budget: string;
  requestedDate: string;
  requestedTime: string;
};

type TutorOption = {
  id: string;
  name: string;
  area: string;
  subjects: string[];
  hourlyRate: string;
};

const statusStyles: Record<RequestRow["status"], string> = {
  OPEN: "bg-amber-100 text-amber-800",
  ASSIGNED: "bg-teal-100 text-teal-800",
  CLOSED: "bg-slate-100 text-slate-700",
};

export default function AdminRequestsTable({
  requests,
  tutors,
  commission,
  currency,
  today,
}: {
  requests: RequestRow[];
  tutors: TutorOption[];
  commission: string;
  currency: string;
  today: string;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("OPEN");
  const [modeFilter, setModeFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedId, setSelectedId] = useState("");

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return requests.filter((request) => {
      const matchesStatus = !statusFilter || request.status === statusFilter;
      const matchesMode = !modeFilter || request.mode === modeFilter;
      const matchesSearch = !search || [
        request.subject,
        request.status,
        request.assignedTutorName || "",
        request.mode,
        request.childName,
        request.childGrade,
        request.parentName,
        request.parentPhone,
        request.parentEmail,
        request.city,
        request.requestedDate,
      ].some((value) => value.toLowerCase().includes(search));
      return matchesStatus && matchesMode && matchesSearch;
    });
  }, [modeFilter, query, requests, statusFilter]);

  const selected = requests.find((request) => request.id === selectedId);

  return (
    <div className="mt-7 space-y-4">
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-64 flex-1">
            Search requests
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Child, parent, subject, date or location" />
          </label>
          <button type="button" onClick={() => setShowFilters((value) => !value)} aria-expanded={showFilters} className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${showFilters ? "border-teal-600 bg-teal-50 text-teal-800" : "border-slate-300 bg-white text-slate-700 hover:border-teal-500"}`}>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 5h14M5.5 10h9M8 15h4" strokeLinecap="round" /></svg>
            Filters
            {(statusFilter || modeFilter) && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-700 px-1.5 text-[10px] text-white">{Number(Boolean(statusFilter)) + Number(Boolean(modeFilter))}</span>}
          </button>
          {(query || statusFilter !== "OPEN" || modeFilter) && <button type="button" onClick={() => { setQuery(""); setStatusFilter("OPEN"); setModeFilter(""); }} className="h-11 rounded-xl px-3 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900">Reset</button>}
        </div>

        {showFilters && (
          <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <label>Request status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="OPEN">Open requests</option><option value="ASSIGNED">Assigned requests</option><option value="CLOSED">Closed requests</option><option value="">All statuses</option></select></label>
            <label>Lesson format<select value={modeFilter} onChange={(event) => setModeFilter(event.target.value)}><option value="">All formats</option><option value="HOME">Home</option><option value="ONLINE">Online</option></select></label>
          </div>
        )}
      </section>

      <div className="flex items-center justify-between px-1 text-sm text-slate-500">
        <p><span className="font-semibold text-slate-800">{filtered.length}</span> {filtered.length === 1 ? "request" : "requests"}</p>
        <p className="hidden sm:block">Oldest requests appear first</p>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-slate-500">No requests match these search and filter settings.</div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="max-h-[calc(100vh-21rem)] overflow-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr><th className="px-5 py-4">Learner & subject</th><th className="px-5 py-4">Parent</th><th className="px-5 py-4">Requested</th><th className="px-5 py-4">Format</th><th className="px-5 py-4">Budget / hr</th><th className="px-5 py-4">Status</th><th className="px-5 py-4">Assigned tutor</th><th className="px-5 py-4 text-right">Details</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((request) => (
                  <tr key={request.id} className="transition hover:bg-teal-50/40">
                    <td className="px-5 py-4"><p className="font-bold text-slate-900">{request.childName}</p><p className="mt-1 text-xs text-slate-500">Grade {request.childGrade} · {request.subject}</p></td>
                    <td className="px-5 py-4"><p className="font-semibold text-slate-800">{request.parentName}</p><p className="mt-1 text-xs text-slate-500">{request.city}</p></td>
                    <td className="whitespace-nowrap px-5 py-4"><p className="font-semibold text-slate-800">{request.requestedDate}</p><p className="mt-1 text-xs text-slate-500">{request.requestedTime}</p></td>
                    <td className="px-5 py-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{request.mode}</span></td>
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">{currency} {request.budget}</td>
                    <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${statusStyles[request.status]}`}>{request.status}</span></td>
                    <td className="px-5 py-4">{request.assignedTutorName ? <span className="font-semibold text-slate-800">{request.assignedTutorName}</span> : <span className="text-slate-400">—</span>}</td>
                    <td className="px-5 py-4 text-right"><button type="button" onClick={() => setSelectedId(request.id)} className="rounded-lg px-3 py-2 font-semibold text-teal-800 hover:bg-teal-100">View more</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby={`request-${selected.id}`} className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div><p className="text-xs font-bold uppercase tracking-[.16em] text-teal-700">Tutor request details</p><h2 id={`request-${selected.id}`} className="mt-1 text-2xl font-bold text-slate-950">{selected.subject} for {selected.childName}</h2><p className="mt-1 text-sm text-slate-500">Submitted {selected.requestedDate} at {selected.requestedTime}</p></div>
              <div className="flex items-center gap-3"><span className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase ${statusStyles[selected.status]}`}>{selected.status}</span><button type="button" onClick={() => setSelectedId("")} className="btn btn-secondary">Close</button></div>
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_.9fr]">
              <div className="space-y-4">
                <section className="rounded-2xl bg-slate-50 p-5"><h3 className="font-bold text-slate-900">Learner and family</h3><dl className="mt-4 grid gap-4 sm:grid-cols-2"><div><dt className="text-xs font-semibold text-slate-500">Child</dt><dd className="mt-1 font-semibold">{selected.childName}, age {selected.childAge}</dd><dd className="mt-1 text-sm text-slate-600">Grade {selected.childGrade}</dd></div><div><dt className="text-xs font-semibold text-slate-500">Parent</dt><dd className="mt-1 font-semibold">{selected.parentName}</dd><dd className="mt-1 text-sm text-slate-600">{selected.parentPhone}</dd><dd className="mt-1 break-all text-sm text-slate-600">{selected.parentEmail}</dd></div></dl></section>
                <section className="rounded-2xl bg-slate-50 p-5"><h3 className="font-bold text-slate-900">Lesson preferences</h3><dl className="mt-4 grid gap-4 sm:grid-cols-2"><div><dt className="text-xs font-semibold text-slate-500">Location</dt><dd className="mt-1 font-semibold">{selected.city}</dd><dd className="mt-1 text-sm leading-5 text-slate-600">{selected.address}</dd></div><div><dt className="text-xs font-semibold text-slate-500">Format and budget</dt><dd className="mt-1 font-semibold">{selected.mode} lessons</dd><dd className="mt-1 text-sm text-slate-600">{currency} {selected.budget} per hour</dd></div></dl><div className="mt-4 border-t border-slate-200 pt-4"><p className="text-xs font-semibold text-slate-500">Preferred schedule</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selected.schedule}</p></div></section>
              </div>

              <aside className="rounded-2xl border border-teal-100 bg-teal-50/50 p-5"><p className="text-xs font-bold uppercase tracking-[.14em] text-teal-800">Next step</p><h3 className="mt-1 text-lg font-bold text-slate-950">Tutor assignment</h3>{selected.status !== "OPEN" ? <p className="mt-4 rounded-xl bg-white p-4 text-sm text-slate-600">This request is {selected.status.toLowerCase()}. Assignment is complete.</p> : tutors.length === 0 ? <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">No approved active tutors are available yet.</p> : <div className="mt-4"><AssignmentForm requestId={selected.id} tutors={tutors} commission={commission} currency={currency} today={today} /></div>}</aside>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
