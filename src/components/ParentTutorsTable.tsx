"use client";

import { useState } from "react";
import { rateTutor } from "@/actions/contracts";

type ParentTutor = {
  id: string;
  tutorName: string;
  subject: string;
  childName: string;
  status: "ACTIVE" | "CANCELLED";
  mode: "HOME" | "ONLINE";
  hourlyRate: string;
  startDate: string;
  endDate: string | null;
  schedule: string;
  bio: string;
  area: string;
  subjects: string[];
  profilePicture: string | null;
  education: { degree: string; institution: string; year: number }[];
  email: string;
  phone: string;
  rating: {
    stars: number;
    comment: string | null;
  } | null;
};

const statusStyles = {
  ACTIVE: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-slate-200 text-slate-700",
};

export default function ParentTutorsTable({
  tutors,
  currency,
}: {
  tutors: ParentTutor[];
  currency: string;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const query = search.trim().toLowerCase();
  const filtered = tutors.filter((tutor) => {
    const matchesStatus =
      !status || tutor.status === status;
    const matchesSearch =
      !query ||
      [
        tutor.tutorName,
        tutor.subject,
        tutor.childName,
        tutor.mode,
        tutor.status,
      ].some((value) =>
        value.toLowerCase().includes(query)
      );

    return matchesStatus && matchesSearch;
  });

  const selected = tutors.find(
    (tutor) => tutor.id === selectedId
  );

  function openDetails(id: string) {
    setSelectedId(id);
    setIsOpen(true);
  }

  return (
    <div className="space-y-5">
      <div className="card grid gap-4 md:grid-cols-[1fr_220px]">
        <label>
          Search tutors
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tutor, subject, child, mode or status"
          />
        </label>

        <label>
          Filter by status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All tutors</option>
            <option value="ACTIVE">Active</option>
            <option value="CANCELLED">Terminated</option>
          </select>
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center text-slate-500">
          No tutors match your search.
        </div>
      ) : (
        <div className="card p-0">
          <div className="max-h-[calc(100vh-18rem)] overflow-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Tutor</th>
                  <th className="px-5 py-4">Child</th>
                  <th className="px-5 py-4">Subject</th>
                  <th className="px-5 py-4">Mode</th>
                  <th className="px-5 py-4">Rate</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">View</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filtered.map((tutor) => (
                  <tr key={tutor.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-semibold">
                      {tutor.tutorName}
                    </td>

                    <td className="px-5 py-4">
                      {tutor.childName}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {tutor.subject}
                    </td>

                    <td className="px-5 py-4">
                      {tutor.mode}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold">
                      {currency} {tutor.hourlyRate}
                    </td>

                    <td className="px-5 py-4">
                      <span className={`badge ${statusStyles[tutor.status]}`}>
                        {tutor.status === "ACTIVE"
                          ? "ACTIVE"
                          : "TERMINATED"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        className="font-semibold text-teal-700 hover:text-teal-900"
                        onClick={() => openDetails(tutor.id)}
                      >
                        View more
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
            aria-labelledby={`parent-tutor-${selected.id}`}
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                  Tutor details
                </p>

                <h2
                  id={`parent-tutor-${selected.id}`}
                  className="mt-2 text-2xl font-bold"
                >
                  {selected.tutorName}
                </h2>

                <p className="mt-1 text-slate-500">
                  {selected.subject} for {selected.childName}
                </p>
              </div>

              {selected.profilePicture && (
                <img
                  src={`/api/tutor/profile-picture/${selected.profilePicture}`}
                  alt={`${selected.tutorName} profile`}
                  className="h-20 w-20 shrink-0 rounded-full object-cover"
                />
              )}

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

              <span className="badge bg-teal-50 text-teal-800">
                {currency} {selected.hourlyRate} / hour
              </span>
            </div>

            <p className="mt-6 whitespace-pre-wrap leading-7 text-slate-600">
              {selected.bio}
            </p>

            <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Teaching area</p>
                <p className="mt-1 font-semibold">{selected.area}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Phone number</p>
                <a
                  href={`tel:${selected.phone}`}
                  className="mt-1 block font-semibold text-teal-700"
                >
                  {selected.phone}
                </a>
              </div>

              <div>
                <p className="text-xs text-slate-500">Email</p>
                <a
                  href={`mailto:${selected.email}`}
                  className="mt-1 block break-all font-semibold text-teal-700"
                >
                  {selected.email}
                </a>
              </div>

              <div>
                <p className="text-xs text-slate-500">Start date</p>
                <p className="mt-1 font-semibold">{selected.startDate}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  {selected.status === "ACTIVE"
                    ? "Contract status"
                    : "Termination date"}
                </p>
                <p className="mt-1 font-semibold">
                  {selected.status === "ACTIVE"
                    ? "Active"
                    : selected.endDate || "Not recorded"}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Subjects</h3>
              {selected.subjects.length ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {selected.subjects.map((subject) => (
                    <span key={subject} className="badge bg-teal-50 text-teal-800">
                      {subject}
                    </span>
                  ))}
                </div>
              ) : <p className="mt-2 text-slate-500">No subjects listed.</p>}
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Education</h3>
              {selected.education.length ? (
                <ul className="mt-2 space-y-2">
                  {selected.education.map((item, index) => (
                    <li key={`${item.degree}-${item.institution}-${item.year}-${index}`} className="rounded-xl bg-slate-50 p-3">
                      <p className="font-semibold">{item.degree}</p>
                      <p className="mt-1 text-sm text-slate-600">{item.institution} · {item.year}</p>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-slate-500">No education details listed.</p>}
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">
                Schedule · {selected.mode}
              </h3>

              <p className="mt-2 whitespace-pre-wrap text-slate-600">
                {selected.schedule}
              </p>
            </div>

            {selected.status === "CANCELLED" && (
              <div className="mt-7 border-t border-slate-200 pt-6">
                <p className="font-semibold">Contract terminated</p>

                <p className="mt-2 text-sm text-slate-500">
                  This contract ended on{" "}
                  {selected.endDate || "the termination date"}.
                  You can now rate this tutor.
                </p>

                {selected.rating ? (
                  <div className="mt-4 rounded-xl bg-slate-50 p-4">
                    <p className="font-semibold text-teal-700">
                      Your rating: {selected.rating.stars}/5
                    </p>

                    {selected.rating.comment && (
                      <p className="mt-2 whitespace-pre-wrap text-slate-600">
                        {selected.rating.comment}
                      </p>
                    )}
                  </div>
                ) : (
                  <form action={rateTutor} className="mt-4 space-y-4">
                    <input type="hidden" name="contractId" value={selected.id} />
                    <label>
                      Rating
                      <select name="stars" required defaultValue="">
                        <option value="" disabled>Select a rating</option>
                        <option value="5">5 - Excellent</option>
                        <option value="4">4 - Good</option>
                        <option value="3">3 - Average</option>
                        <option value="2">2 - Poor</option>
                        <option value="1">1 - Very poor</option>
                      </select>
                    </label>
                    <label>
                      Comment (optional)
                      <textarea name="comment" rows={3} maxLength={2000} placeholder="Share your experience." />
                    </label>
                    <button type="submit" className="btn">Submit rating</button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
