"use client";

import { useState } from "react";
import { setTutorAccountStatus } from "@/actions/admin";

type Tutor = {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  accountStatus: "ACTIVE" | "SUSPENDED";
  profilePicture: string | null;
  area: string;
  subjects: string[];
  hourlyRate: string;
  ratingAverage: string;
  contractCount: number;
  bio: string;
  createdAt: string;
  rejectReason: string | null;
  education: {
    id: string;
    degree: string;
    institution: string;
    year: number;
  }[];
  documents: {
    id: string;
    type: string;
    fileSize: number;
  }[];
};

const statusStyles = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-red-100 text-red-800",
};

export default function AdminTutorsTable({
  tutors,
  currency,
}: {
  tutors: Tutor[];
  currency: string;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const query = search.trim().toLowerCase();
  const filtered = tutors.filter((tutor) => {
    const matchesStatus = !status || tutor.status === status;
    const matchesSearch = !query || [
      tutor.name,
      tutor.email,
      tutor.phone,
      tutor.area,
      tutor.status,
      ...tutor.subjects,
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
            placeholder="Name, email, phone, area, subject or status"
          />
        </label>

        <label>
          Filter by status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </label>
      </div>

      <div className="card p-0">
        <div className="max-h-[calc(100vh-18rem)] overflow-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="sticky top-0 z-10 bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Tutor</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Area</th>
                <th className="px-5 py-4">Subjects</th>
                <th className="px-5 py-4">Rate</th>
                <th className="px-5 py-4">Contracts</th>
                <th className="px-5 py-4">Rating</th>
                <th className="px-5 py-4 text-right">View</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filtered.map((tutor) => (
                <tr key={tutor.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {tutor.profilePicture ? (
                        <img
                          src={`/api/tutor/profile-picture/${tutor.profilePicture}`}
                          alt={`${tutor.name} profile`}
                          className="h-10 w-10 rounded-xl object-cover"
                        />
                      ) : (
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 font-bold text-teal-800">
                          {tutor.name.charAt(0).toUpperCase()}
                        </span>
                      )}

                      <div>
                        <p className="font-semibold">{tutor.name}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {tutor.email}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span className={`badge ${statusStyles[tutor.status]}`}>
                      {tutor.status}
                    </span>
                    {tutor.accountStatus === "SUSPENDED" && (
                      <span className="mt-2 block text-xs font-semibold text-red-700">Account disabled</span>
                    )}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {tutor.area}
                  </td>

                  <td className="max-w-80 px-5 py-4 text-slate-600">
                    {tutor.subjects.join(", ")}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 font-semibold">
                    {currency} {tutor.hourlyRate}
                  </td>

                  <td className="px-5 py-4 font-semibold">
                    {tutor.contractCount}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    ★ {tutor.ratingAverage}
                  </td>

                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      className="font-semibold text-teal-700 hover:text-teal-900"
                      onClick={() => openDetails(tutor.id)}
                    >
                      View details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="p-10 text-center text-slate-500">
              No tutors match your search.
            </div>
          )}
        </div>
      </div>

      {isOpen && selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`tutor-detail-${selected.id}`}
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {selected.profilePicture ? (
                  <img
                    src={`/api/tutor/profile-picture/${selected.profilePicture}`}
                    alt={`${selected.name} profile`}
                    className="h-20 w-20 rounded-2xl object-cover"
                  />
                ) : (
                  <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-teal-100 text-2xl font-bold text-teal-800">
                    {selected.name.charAt(0).toUpperCase()}
                  </span>
                )}

                <div>
                  <h2
                    id={`tutor-detail-${selected.id}`}
                    className="text-2xl font-bold"
                  >
                    {selected.name}
                  </h2>

                  <p className="mt-1 text-slate-500">
                    {selected.email}
                  </p>

                  <p className="mt-1 text-slate-500">
                    {selected.phone}
                  </p>
                </div>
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
                {selected.status}
              </span>

              <span className="badge bg-amber-100 text-amber-800">
                ★ {selected.ratingAverage}
              </span>
            </div>

            <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 md:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">Hourly rate</p>
                <p className="mt-2 font-semibold">
                  {currency} {selected.hourlyRate}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Service area</p>
                <p className="mt-2 font-semibold">{selected.area}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Registered</p>
                <p className="mt-2 font-semibold">{selected.createdAt}</p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Subjects</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {selected.subjects.map((subject) => (
                  <span
                    key={subject}
                    className="badge bg-teal-50 text-teal-800"
                  >
                    {subject}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Biography</h3>
              <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-600">
                {selected.bio}
              </p>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Education history</h3>
              <div className="mt-3 space-y-2">
                {selected.education.map((education) => (
                  <p
                    key={education.id}
                    className="rounded-lg bg-slate-50 p-3 text-sm"
                  >
                    <strong>{education.degree}</strong>
                    {" — "}
                    {education.institution} · {education.year}
                  </p>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Private documents</h3>
              <div className="mt-3 flex flex-wrap gap-3">
                {selected.documents.map((document) => (
                  <a
                    key={document.id}
                    href={`/api/admin/documents/${document.id}`}
                    className="btn btn-secondary"
                  >
                    ↓ {document.type} ·{" "}
                    {Math.ceil(document.fileSize / 1024)} KB
                  </a>
                ))}
              </div>
            </div>

            {selected.status === "REJECTED" &&
              selected.rejectReason && (
                <div className="alert-error mt-6">
                  <strong>Rejection reason:</strong>
                  <p className="mt-2 whitespace-pre-wrap">
                    {selected.rejectReason}
                  </p>
                </div>
              )}

            <div className={`mt-8 rounded-2xl border p-5 ${selected.accountStatus === "ACTIVE" ? "border-red-200 bg-red-50" : "border-emerald-200 bg-emerald-50"}`}>
              <h3 className={`font-bold ${selected.accountStatus === "ACTIVE" ? "text-red-900" : "text-emerald-900"}`}>Account access</h3>
              <p className={`mt-2 text-sm leading-6 ${selected.accountStatus === "ACTIVE" ? "text-red-800" : "text-emerald-800"}`}>
                {selected.accountStatus === "ACTIVE"
                  ? "Disabling blocks this tutor from signing in and removes their profile from public tutor listings. Contract and payout history stays intact."
                  : "This tutor cannot currently sign in and their profile is hidden from public tutor listings. Enable access to restore their account."}
              </p>
              <form
                action={setTutorAccountStatus}
                className="mt-4"
                onSubmit={(event) => {
                  const disabling = selected.accountStatus === "ACTIVE";
                  const prompt = disabling
                    ? `Disable ${selected.name}'s account? They will lose sign-in access. Existing contracts and payout history will be preserved.`
                    : `Enable ${selected.name}'s account and restore sign-in access?`;
                  if (!window.confirm(prompt)) {
                    event.preventDefault();
                  }
                }}
              >
                <input type="hidden" name="tutorId" value={selected.id} />
                <input type="hidden" name="status" value={selected.accountStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE"} />
                <button type="submit" className={selected.accountStatus === "ACTIVE" ? "btn btn-danger" : "btn"}>
                  {selected.accountStatus === "ACTIVE" ? "Disable account" : "Enable account"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
