"use client";

import { useState } from "react";

type Session = {
  id: string;
  date: string;
  hours: string;
  lesson: string;
  status: "SUBMITTED" | "APPROVED" | "DISPUTED" | "REJECTED";
  earnings: string | null;
};

type Contract = {
  id: string;
  subject: string;
  childName: string;
  childGrade: string;
  mode: "HOME" | "ONLINE";
  schedule: string;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  startDate: string;
  endDate: string | null;
  parentRatePerHour: string;
  commissionPercent: string;
  earningsPerHour: string;
  sessions: Session[];
};

const statusStyles = {
  ACTIVE: "bg-emerald-100 text-emerald-800",
  COMPLETED: "bg-blue-100 text-blue-800",
  CANCELLED: "bg-slate-200 text-slate-700",
};

export default function TutorContractsList({
  contracts,
  currency,
}: {
  contracts: Contract[];
  currency: string;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<Contract["status"]>("ACTIVE");
  const [selectedId, setSelectedId] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const query = search.trim().toLowerCase();
  const filtered = contracts.filter((contract) => {
    const matchesStatus = contract.status === status;
    const matchesSearch =
      !query ||
      [
        contract.subject,
        contract.childName,
        contract.childGrade,
        contract.mode,
        contract.status,
      ].some((value) =>
        value.toLowerCase().includes(query)
      );

    return matchesStatus && matchesSearch;
  });

  const selected = contracts.find(
    (contract) => contract.id === selectedId
  );

  function openDetails(id: string) {
    setSelectedId(id);
    setIsOpen(true);
  }

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          {([
            { value: "ACTIVE", label: "Active contracts", tone: "emerald" },
            { value: "COMPLETED", label: "Completed contracts", tone: "blue" },
            { value: "CANCELLED", label: "Terminated contracts", tone: "slate" },
          ] as const).map((item) => {
            const count = contracts.filter((contract) => contract.status === item.value).length;
            const selected = status === item.value;
            const selectedTone = item.tone === "emerald"
              ? "border-emerald-300 bg-emerald-50 ring-2 ring-emerald-100"
              : item.tone === "blue"
                ? "border-blue-300 bg-blue-50 ring-2 ring-blue-100"
                : "border-slate-300 bg-slate-100 ring-2 ring-slate-200";
            const countTone = item.tone === "emerald"
              ? "bg-emerald-100 text-emerald-800"
              : item.tone === "blue"
                ? "bg-blue-100 text-blue-800"
                : "bg-slate-200 text-slate-700";
            return <button key={item.value} type="button" onClick={() => setStatus(item.value)} aria-pressed={selected} className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${selected ? selectedTone : "border-slate-200 bg-slate-50 hover:border-slate-300"}`}>
              <span><span className="block text-sm font-bold text-slate-900">{item.label}</span><span className="mt-1 block text-xs text-slate-500">{selected ? "Currently viewing" : "View contract history"}</span></span>
              <span className={`flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-sm font-bold ${countTone}`}>{count}</span>
            </button>;
          })}
        </div>
        <label>
          Search contracts
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Subject, child, grade, mode or status"
          />
        </label>

      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-slate-500">
          {query ? "No contracts match your search." : status === "ACTIVE" ? "No active contracts yet." : status === "COMPLETED" ? "No completed contracts yet." : "No terminated contracts."}
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((contract) => (
            <article
              key={contract.id}
              className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-lg sm:p-6"
            >
              <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${contract.status === "ACTIVE" ? "bg-gradient-to-r from-teal-500 to-emerald-400" : contract.status === "COMPLETED" ? "bg-blue-400" : "bg-slate-300"}`} />
              <div>
                <h2 className="text-xl font-bold">
                  {contract.subject}
                </h2>

                <p className="mt-1 text-slate-500">
                  {contract.childName} · {contract.childGrade}
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  {contract.mode} · Started {contract.startDate}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className={`badge ${statusStyles[contract.status]}`}>
                  {contract.status === "ACTIVE" ? "ACTIVE" : contract.status === "COMPLETED" ? "COMPLETED" : "TERMINATED"}
                </span>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => openDetails(contract.id)}
                >
                  View details
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {isOpen && selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`contract-detail-${selected.id}`}
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                  Contract details
                </p>

                <h2
                  id={`contract-detail-${selected.id}`}
                  className="mt-2 text-2xl font-bold"
                >
                  {selected.subject}
                </h2>

                <p className="mt-1 text-slate-500">
                  {selected.childName} · {selected.childGrade}
                </p>
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className={`badge ${statusStyles[selected.status]}`}>
                {selected.status === "ACTIVE"
                  ? "ACTIVE"
                  : "TERMINATED"}
              </span>

              <span className="badge bg-slate-100 text-slate-700">
                Parent rate: {currency} {selected.parentRatePerHour} / hour
              </span>
              <span className="badge bg-amber-50 text-amber-800">
                Commission: {selected.commissionPercent}%
              </span>
              <span className="badge bg-teal-50 text-teal-800">
                Tutor earnings: {currency} {selected.earningsPerHour} / hour
              </span>
            </div>

            <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">Teaching mode</p>
                <p className="mt-2 font-semibold">{selected.mode}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Start date</p>
                <p className="mt-2 font-semibold">{selected.startDate}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  {selected.status === "ACTIVE" ? "Contract status" : selected.status === "COMPLETED" ? "Completion date" : "Termination date"}
                </p>
                <p className="mt-2 font-semibold">
                  {selected.status === "ACTIVE" ? "Active" : selected.endDate || "Not recorded"}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Schedule</h3>
              <p className="mt-2 whitespace-pre-wrap text-slate-600">
                {selected.schedule}
              </p>
            </div>

            {selected.status !== "ACTIVE" && (
              <section className="mt-7 border-t border-slate-200 pt-6">
                <h3 className="text-lg font-bold">Contract history</h3>

                {selected.sessions.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    No session logs were recorded for this contract.
                  </p>
                ) : (
                  <>
                    <div className="mt-4 max-h-72 overflow-auto rounded-xl border border-slate-200">
                      <table className="w-full text-left text-sm">
                        <thead className="sticky top-0 bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
                          <tr>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Hours</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Earnings</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {selected.sessions.map((session) => (
                            <tr key={session.id}>
                              <td className="whitespace-nowrap px-4 py-3">
                                {session.date}
                              </td>
                              <td className="px-4 py-3">
                                {session.hours}
                              </td>
                              <td className="px-4 py-3">
                                {session.status}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 font-semibold text-teal-700">
                                {session.earnings
                                  ? `${currency} ${session.earnings}`
                                  : "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-5 space-y-3">
                      {selected.sessions.map((session) => (
                        <div
                          key={session.id}
                          className="rounded-xl bg-slate-50 p-4"
                        >
                          <p className="text-sm font-semibold">
                            {session.date} · {session.hours} hours
                          </p>

                          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                            {session.lesson}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
