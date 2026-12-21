"use client";

import { useState } from "react";

type TutorLog = {
  id: string;
  date: string;
  hours: string;
  lesson: string;
  extraNotes: string | null;
  approvalNote: string | null;
  status: "SUBMITTED" | "APPROVED" | "DISPUTED" | "REJECTED";
  earnings: string | null;
  subject: string;
  childName: string;
};

const statusStyles = {
  SUBMITTED: "bg-amber-100 text-amber-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  DISPUTED: "bg-orange-100 text-orange-800",
  REJECTED: "bg-red-100 text-red-800",
};

export default function TutorLogsTable({
  logs,
  currency,
}: {
  logs: TutorLog[];
  currency: string;
}) {
  const [selectedId, setSelectedId] = useState(logs[0]?.id || "");
  const [isOpen, setIsOpen] = useState(false);
  const selected =
    logs.find((log) => log.id === selectedId) || logs[0];

  if (!selected) {
    return null;
  }

  function openDetails(id: string) {
    setSelectedId(id);
    setIsOpen(true);
  }

  return (
    <>
      <div className="card p-0">
        <div className="max-h-[calc(100vh-13rem)] overflow-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="sticky top-0 z-10 bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Child</th>
                <th className="px-5 py-4">Subject</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Hours</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Earnings</th>
                <th className="px-5 py-4 text-right">View</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className={
                    selected.id === log.id && isOpen
                      ? "bg-teal-50"
                      : "hover:bg-slate-50"
                  }
                >
                  <td className="px-5 py-4 font-semibold">
                    {log.childName}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {log.subject}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    {log.date}
                  </td>

                  <td className="px-5 py-4">
                    {log.hours}
                  </td>

                  <td className="px-5 py-4">
                    <span className={`badge ${statusStyles[log.status]}`}>
                      {log.status}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-teal-700">
                    {log.earnings
                      ? `${currency} ${log.earnings}`
                      : "—"}
                  </td>

                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      className="font-semibold text-teal-700 hover:text-teal-900"
                      onClick={() => openDetails(log.id)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
            aria-labelledby={`session-details-${selected.id}`}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                  Session details
                </p>

                <h2
                  id={`session-details-${selected.id}`}
                  className="mt-2 text-2xl font-bold"
                >
                  {selected.subject}
                </h2>

                <p className="mt-1 text-slate-500">
                  {selected.childName}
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

              <p className="font-semibold text-teal-700">
                {selected.earnings
                  ? `${currency} ${selected.earnings}`
                  : "Pending earnings"}
              </p>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4">
              <div>
                <dt className="text-xs text-slate-500">Date</dt>
                <dd className="mt-1 font-semibold">{selected.date}</dd>
              </div>

              <div>
                <dt className="text-xs text-slate-500">Hours</dt>
                <dd className="mt-1 font-semibold">{selected.hours}</dd>
              </div>
            </dl>

            <div className="mt-6">
              <h3 className="font-semibold">Lesson taught</h3>
              <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-600">
                {selected.lesson}
              </p>
            </div>

            {selected.extraNotes && (
              <div className="mt-5">
                <h3 className="font-semibold">Additional notes</h3>
                <p className="mt-2 whitespace-pre-wrap text-slate-600">
                  {selected.extraNotes}
                </p>
              </div>
            )}

            {selected.approvalNote &&
              (
                selected.status === "DISPUTED" ||
                selected.status === "REJECTED"
              ) && (
                <div className="mt-5 rounded-xl bg-amber-50 p-4 text-amber-900">
                  <p className="font-semibold">Administrator feedback</p>
                  <p className="mt-2 whitespace-pre-wrap">
                    {selected.approvalNote}
                  </p>
                </div>
              )}
          </div>
        </div>
      )}
    </>
  );
}
