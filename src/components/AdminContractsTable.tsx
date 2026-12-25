"use client";

import { useMemo, useState } from "react";
import { completeContract, terminateContract } from "@/actions/contracts";

type ContractRow = {
  id: string;
  subject: string;
  childName: string;
  childGrade: string;
  tutorName: string;
  tutorPhone: string;
  parentName: string;
  parentPhone: string;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  mode: "HOME" | "ONLINE";
  schedule: string;
  startDate: string;
  endDate: string | null;
  createdDate: string;
  hourlyRate: string;
  commissionPercent: string;
  tutorShare: string;
  adminShare: string;
};

const statusStyles: Record<ContractRow["status"], string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800",
  COMPLETED: "bg-blue-100 text-blue-800",
  CANCELLED: "bg-slate-200 text-slate-700",
};

export default function AdminContractsTable({ contracts, currency }: { contracts: ContractRow[]; currency: string }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modeFilter, setModeFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [showTerminationComment, setShowTerminationComment] = useState(false);
  const [showCompletionConfirmation, setShowCompletionConfirmation] = useState(false);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return contracts.filter((contract) => {
      const matchesStatus = !statusFilter || contract.status === statusFilter;
      const matchesMode = !modeFilter || contract.mode === modeFilter;
      const matchesSearch = !search || [
        contract.subject,
        contract.childName,
        contract.childGrade,
        contract.tutorName,
        contract.tutorPhone,
        contract.parentName,
        contract.parentPhone,
        contract.status,
        contract.mode,
        contract.startDate,
      ].some((value) => value.toLowerCase().includes(search));
      return matchesStatus && matchesMode && matchesSearch;
    });
  }, [contracts, modeFilter, query, statusFilter]);
  const selected = contracts.find((contract) => contract.id === selectedId);
  const activeCount = contracts.filter((contract) => contract.status === "ACTIVE").length;
  const completedCount = contracts.filter((contract) => contract.status === "COMPLETED").length;
  const endedCount = contracts.filter((contract) => contract.status === "CANCELLED").length;

  return (
    <div className="mt-7 space-y-5">
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Active</p><p className="mt-1 text-2xl font-bold text-slate-950">{activeCount}</p></div>
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-blue-800">Completed</p><p className="mt-1 text-2xl font-bold text-slate-950">{completedCount}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-600">Cancelled</p><p className="mt-1 text-2xl font-bold text-slate-950">{endedCount}</p></div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-64 flex-1">Search contracts<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Child, tutor, parent, subject or date" /></label>
          <button type="button" onClick={() => setShowFilters((value) => !value)} aria-expanded={showFilters} className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${showFilters ? "border-teal-600 bg-teal-50 text-teal-800" : "border-slate-300 bg-white text-slate-700 hover:border-teal-500"}`}>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 5h14M5.5 10h9M8 15h4" strokeLinecap="round" /></svg>Filters{(statusFilter || modeFilter) && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-700 px-1.5 text-[10px] text-white">{Number(Boolean(statusFilter)) + Number(Boolean(modeFilter))}</span>}
          </button>
          {(query || statusFilter || modeFilter) && <button type="button" onClick={() => { setQuery(""); setStatusFilter(""); setModeFilter(""); }} className="h-11 rounded-xl px-3 text-sm font-semibold text-slate-500 hover:bg-slate-100">Clear</button>}
        </div>
        {showFilters && <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2"><label>Contract status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select></label><label>Lesson format<select value={modeFilter} onChange={(event) => setModeFilter(event.target.value)}><option value="">All formats</option><option value="HOME">Home</option><option value="ONLINE">Online</option></select></label></div>}
      </section>

      <p className="px-1 text-sm text-slate-500"><span className="font-semibold text-slate-800">{filtered.length}</span> {filtered.length === 1 ? "contract" : "contracts"}</p>
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-slate-500">No contracts match these search and filter settings.</div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="max-h-[calc(100vh-22rem)] overflow-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-4">Learner & subject</th><th className="px-5 py-4">Tutor</th><th className="px-5 py-4">Parent</th><th className="px-5 py-4">Start date</th><th className="px-5 py-4">Rate / hr</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Details</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((contract) => <tr key={contract.id} className="transition hover:bg-teal-50/40">
                  <td className="px-5 py-4"><p className="font-bold text-slate-900">{contract.childName}</p><p className="mt-1 text-xs text-slate-500">Grade {contract.childGrade} · {contract.subject}</p></td>
                  <td className="px-5 py-4"><p className="font-semibold text-slate-800">{contract.tutorName}</p><p className="mt-1 text-xs text-slate-500">{contract.tutorPhone}</p></td>
                  <td className="px-5 py-4"><p className="font-semibold text-slate-800">{contract.parentName}</p><p className="mt-1 text-xs text-slate-500">{contract.parentPhone}</p></td>
                  <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">{contract.startDate}</td>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">{currency} {contract.hourlyRate}</td>
                  <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${statusStyles[contract.status]}`}>{contract.status}</span></td>
                  <td className="px-5 py-4 text-right"><button type="button" onClick={() => { setSelectedId(contract.id); setShowTerminationComment(false); setShowCompletionConfirmation(false); }} className="rounded-lg px-3 py-2 font-semibold text-teal-800 hover:bg-teal-100">View more</button></td>
                </tr>)}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby={`contract-${selected.id}`} className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-teal-700">Contract details</p><h2 id={`contract-${selected.id}`} className="mt-1 text-2xl font-bold text-slate-950">{selected.subject} · {selected.childName}</h2><p className="mt-1 text-sm text-slate-500">Created {selected.createdDate}</p></div><div className="flex items-center gap-3"><span className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase ${statusStyles[selected.status]}`}>{selected.status}</span><button type="button" onClick={() => setSelectedId("")} className="btn btn-secondary">Close</button></div></div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2"><section className="rounded-2xl bg-slate-50 p-5"><h3 className="font-bold text-slate-900">People</h3><div className="mt-4 space-y-4"><div><p className="text-xs font-semibold text-slate-500">Tutor</p><p className="mt-1 font-semibold">{selected.tutorName}</p><a href={`tel:${selected.tutorPhone}`} className="mt-1 block text-sm text-teal-800">{selected.tutorPhone}</a></div><div><p className="text-xs font-semibold text-slate-500">Parent</p><p className="mt-1 font-semibold">{selected.parentName}</p><a href={`tel:${selected.parentPhone}`} className="mt-1 block text-sm text-teal-800">{selected.parentPhone}</a></div></div></section><section className="rounded-2xl bg-slate-50 p-5"><h3 className="font-bold text-slate-900">Lesson details</h3><dl className="mt-4 grid grid-cols-2 gap-4"><div><dt className="text-xs font-semibold text-slate-500">Learner</dt><dd className="mt-1 font-semibold">{selected.childName}</dd><dd className="mt-1 text-sm text-slate-600">Grade {selected.childGrade}</dd></div><div><dt className="text-xs font-semibold text-slate-500">Format</dt><dd className="mt-1 font-semibold">{selected.mode}</dd></div><div><dt className="text-xs font-semibold text-slate-500">Start date</dt><dd className="mt-1 font-semibold">{selected.startDate}</dd></div><div><dt className="text-xs font-semibold text-slate-500">End date</dt><dd className="mt-1 font-semibold">{selected.endDate || "Not set"}</dd></div></dl></section></div>

            <section className="mt-4 rounded-2xl border border-teal-100 bg-teal-50/50 p-5"><h3 className="font-bold text-slate-900">Hourly rate breakdown</h3><div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-white p-4"><p className="text-xs text-slate-500">Contract rate</p><p className="mt-1 font-bold">{currency} {selected.hourlyRate}</p></div><div className="rounded-xl bg-white p-4"><p className="text-xs text-slate-500">Tutor share</p><p className="mt-1 font-bold text-teal-800">{currency} {selected.tutorShare}</p></div><div className="rounded-xl bg-white p-4"><p className="text-xs text-slate-500">Admin share · {selected.commissionPercent}%</p><p className="mt-1 font-bold text-blue-800">{currency} {selected.adminShare}</p></div></div></section>
            <section className="mt-4 rounded-2xl bg-slate-50 p-5"><h3 className="font-bold text-slate-900">Preferred schedule</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selected.schedule}</p></section>

            <div className="mt-5 flex flex-wrap items-end gap-4 border-t border-slate-100 pt-5">
              {selected.status === "ACTIVE" && <>
                {!showCompletionConfirmation ? (
                  <button type="button" className="btn" onClick={() => setShowCompletionConfirmation(true)}>Complete contract</button>
                ) : (
                  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4" role="presentation">
                    <div role="dialog" aria-modal="true" aria-labelledby="complete-contract-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                      <p id="complete-contract-title" className="text-lg font-bold text-slate-950">Complete this contract?</p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">This marks the agreement as successfully fulfilled and closes the related request.</p>
                      <form action={completeContract} className="mt-5 flex flex-wrap gap-2">
                        <input type="hidden" name="contractId" value={selected.id} />
                        <button type="submit" className="btn">Confirm completion</button>
                        <button type="button" className="btn btn-secondary" onClick={() => setShowCompletionConfirmation(false)}>Cancel</button>
                      </form>
                    </div>
                  </div>
                )}
                {!showTerminationComment ? (
                  <button type="button" className="btn btn-danger" onClick={() => setShowTerminationComment(true)}>Terminate contract</button>
                ) : (
                  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4" role="presentation">
                    <div role="dialog" aria-modal="true" aria-labelledby="terminate-contract-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                      <p id="terminate-contract-title" className="text-lg font-bold text-slate-950">Terminate this contract?</p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">Add an optional comment explaining why this agreement is being stopped.</p>
                      <form action={terminateContract} className="mt-5">
                        <input type="hidden" name="contractId" value={selected.id} />
                        <label>Termination comment (optional)<textarea name="comment" rows={3} maxLength={1000} placeholder="Why is this contract being terminated?" /></label>
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button type="submit" className="btn btn-danger">Confirm termination</button>
                          <button type="button" className="btn btn-secondary" onClick={() => setShowTerminationComment(false)}>Cancel</button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
