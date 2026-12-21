"use client";

import { useState, type ReactNode } from "react";

type AdminSession = {
  id: string;
  subject: string;
  childName: string;
  childGrade: string;
  tutorName: string;
  tutorPhone: string;
  parentName: string;
  parentPhone: string;
  date: string;
  hours: string;
  mode: string;
  status: "SUBMITTED" | "APPROVED" | "DISPUTED" | "REJECTED";
  schedule: string;
  lesson: string;
  extraNotes: string | null;
  approvalNote: string | null;
  currency: string;
  financialTitle?: string;
  rate?: string;
  commission?: string;
  billed?: string;
  tutorAmount?: string;
  adminAmount?: string;
  approvedAt?: string;
  review: ReactNode;
};

const statusStyles = {
  SUBMITTED: "bg-blue-100 text-blue-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  DISPUTED: "bg-amber-100 text-amber-800",
  REJECTED: "bg-red-100 text-red-800",
};

export default function AdminSessionsTable({
  sessions,
}: {
  sessions: AdminSession[];
}) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(
    sessions[0]?.id || ""
  );
  const [isOpen, setIsOpen] = useState(false);

  const query = search.trim().toLowerCase();
  const filtered = sessions.filter((session) =>
    [
      session.subject,
      session.childName,
      session.childGrade,
      session.tutorName,
      session.parentName,
      session.date,
      session.status,
    ].some((value) =>
      value.toLowerCase().includes(query)
    )
  );

  const selected =
    filtered.find((session) => session.id === selectedId) ||
    filtered[0];

  function openDetails(id: string) {
    setSelectedId(id);
    setIsOpen(true);
  }

  if (!selected) {
    return (
      <div className="card text-center">
        <p className="font-semibold">No sessions match your search.</p>
        <button
          type="button"
          className="btn btn-secondary mt-4"
          onClick={() => setSearch("")}
        >
          Clear search
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="card">
        <label>
          Search session logs
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tutor, parent, child, subject, date or status"
          />
        </label>
      </div>

      <div>
        <div className="card p-0">
          <div className="max-h-[calc(100vh-18rem)] overflow-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Tutor</th>
                  <th className="px-5 py-4">Child</th>
                  <th className="px-5 py-4">Subject</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Hours</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">View</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filtered.map((session) => (
                  <tr
                    key={session.id}
                    className={
                      selected.id === session.id
                        ? "bg-teal-50"
                        : "hover:bg-slate-50"
                    }
                  >
                    <td className="px-5 py-4 font-semibold">
                      {session.tutorName}
                    </td>

                    <td className="px-5 py-4">
                      {session.childName}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {session.subject}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {session.date}
                    </td>

                    <td className="px-5 py-4">
                      {session.hours}
                    </td>

                    <td className="px-5 py-4">
                      <span className={`badge ${statusStyles[session.status]}`}>
                        {session.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        className="font-semibold text-teal-700 hover:text-teal-900"
                        onClick={() => openDetails(session.id)}
                      >
                        View log
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`session-log-${selected.id}`}
            className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                  Session log
                </p>

                <h2
                  id={`session-log-${selected.id}`}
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

            <div className="mt-6 flex items-center justify-between gap-4">
              <span className={`badge ${statusStyles[selected.status]}`}>
                {selected.status}
              </span>
            </div>

            <div className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Tutor</p>
                <p className="mt-1 font-semibold">{selected.tutorName}</p>
                <p className="mt-1 text-sm">{selected.tutorPhone}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Parent</p>
                <p className="mt-1 font-semibold">{selected.parentName}</p>
                <a
                  href={`tel:${selected.parentPhone}`}
                  className="mt-1 block text-sm font-semibold text-teal-700"
                >
                  {selected.parentPhone}
                </a>
              </div>

              <div>
                <p className="text-xs text-slate-500">Teaching date</p>
                <p className="mt-1 font-semibold">{selected.date}</p>
                <p className="mt-1 text-sm">{selected.mode}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Hours taught</p>
                <p className="mt-1 text-xl font-bold">{selected.hours}</p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Preferred schedule</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-500">
                {selected.schedule}
              </p>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Lesson taught</h3>
              <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-600">
                {selected.lesson}
              </p>
            </div>

            {selected.extraNotes && (
              <div className="mt-5">
                <h3 className="font-semibold">Tutor notes</h3>
                <p className="mt-2 whitespace-pre-wrap text-slate-600">
                  {selected.extraNotes}
                </p>
              </div>
            )}

            {selected.approvalNote && (
              <div className="mt-5 rounded-xl bg-blue-50 p-4 text-blue-900">
                <p className="font-semibold">Review note</p>
                <p className="mt-2 whitespace-pre-wrap">
                  {selected.approvalNote}
                </p>
              </div>
            )}

            {selected.financialTitle && (
              <section className="mt-6 rounded-xl border border-teal-100 bg-teal-50 p-5">
                <h3 className="font-bold text-teal-900">
                  {selected.financialTitle}
                </h3>

                <p className="mt-2 text-sm text-teal-800">
                  Hourly rate: {selected.currency} {selected.rate}
                  {" · "}Commission: {selected.commission}%
                </p>

                <div className="mt-5 grid gap-5 md:grid-cols-3">
                  <div>
                    <p className="text-sm text-teal-800">Parent charge</p>
                    <p className="mt-2 text-lg font-bold">
                      {selected.currency} {selected.billed}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-teal-800">Tutor earnings</p>
                    <p className="mt-2 text-lg font-bold">
                      {selected.currency} {selected.tutorAmount}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-teal-800">Admin commission</p>
                    <p className="mt-2 text-lg font-bold">
                      {selected.currency} {selected.adminAmount}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {selected.approvedAt && (
              <p className="mt-5 text-xs text-slate-500">
                Approved on {selected.approvedAt}
              </p>
            )}

            {selected.review && (
              <div className="mt-7 border-t border-slate-200 pt-6">
                {selected.review}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
