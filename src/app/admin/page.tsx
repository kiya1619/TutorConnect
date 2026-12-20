import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import StatusBadge from "@/components/StatusBadge";
import { reviewTutor } from "@/actions/admin";
import type { TutorStatus } from "@prisma/client";

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    tutorId?: string;
    error?: string;
    success?: string;
  }>;
}) {
  const admin = await requireRole("ADMIN");

  const params = await searchParams;

  const statuses: TutorStatus[] = [
    "PENDING",
    "APPROVED",
    "REJECTED",
  ];

  const selectedStatus =
    statuses.find((status) => status === params.status)
    || "PENDING";

  const [
    pending,
    approved,
    rejected,
    tutors,
    settings,
  ] = await Promise.all([
    db.tutor.count({
      where: { status: "PENDING" },
    }),

    db.tutor.count({
      where: { status: "APPROVED" },
    }),

    db.tutor.count({
      where: { status: "REJECTED" },
    }),

    db.tutor.findMany({
      where: {
        status: selectedStatus,
      },

      orderBy: {
        createdAt: "desc",
      },

      include: {
        user: {
          select: {
            name: true,
            email: true,
            phone: true,
          },
        },

        education: true,

        documents: {
          select: {
            id: true,
            type: true,
            fileSize: true,
          },
        },
      },
    }),

    db.settings.findUnique({
      where: { id: 1 },
    }),
  ]);

  const selectedTutor =
    tutors.find((tutor) => tutor.userId === params.tutorId)
    || null;

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">

      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
          Administration
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Admin Dashboard
        </h1>

        <p className="mt-2 text-slate-500">
          Welcome, {admin.name}. Manage tutor applications.
        </p>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">

        <div className="card border border-amber-200 bg-amber-50">
          <p className="text-sm font-medium text-amber-800">
            Pending tutors
          </p>

          <p className="mt-3 text-3xl font-bold text-amber-700">
            {pending}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Approved tutors
          </p>

          <p className="mt-3 text-3xl font-bold text-emerald-600">
            {approved}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Rejected tutors
          </p>

          <p className="mt-3 text-3xl font-bold text-red-600">
            {rejected}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Default commission
          </p>

          <p className="mt-3 text-3xl font-bold">
            {settings?.defaultCommissionPercent.toFixed(2)
              || "30.00"}%
          </p>
        </div>

      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">
          Tutor applications
        </h2>

        <div className="flex flex-wrap gap-2">
          {statuses.map((status) => (
            <Link
              key={status}
              href={`/admin?status=${status}`}
              className={
                selectedStatus === status
                  ? "btn"
                  : "btn btn-secondary"
              }
            >
              {status.charAt(0) +
                status.slice(1).toLowerCase()}
            </Link>
          ))}
        </div>
      </div>

      {tutors.length === 0 ? (
        <div className="card py-14 text-center">
          <h3 className="text-lg font-semibold">
            No applications found
          </h3>

          <p className="mt-2 text-slate-500">
            There are no tutors in this category.
          </p>
        </div>
      ) : (
        <>
        <div className="card divide-y divide-slate-100 p-0">
          {tutors.map((tutor) => (
            <div
              key={tutor.userId}
              className="flex items-center justify-between gap-4 px-5 py-4"
            >
              <p className="font-semibold text-slate-900">
                {tutor.user.name}
              </p>

              <Link
                href={`/admin?status=${selectedStatus}&tutorId=${tutor.userId}`}
                className="shrink-0 text-sm font-semibold text-teal-700 hover:text-teal-900"
              >
                View details
              </Link>
            </div>
          ))}
        </div>

        {selectedTutor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <article
              key={selectedTutor.userId}
              className="card max-h-[90vh] w-full max-w-4xl overflow-y-auto"
            >

            <div className="flex flex-wrap items-start justify-between gap-4">
              <Link
                href={`/admin?status=${selectedStatus}`}
                aria-label="Close tutor details"
                className="order-first ml-auto flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-xl leading-none text-slate-500 hover:bg-slate-50"
              >
                ×
              </Link>

              <div>
                <h3 className="text-xl font-bold">
                  {selectedTutor.user.name}
                </h3>

                <p className="mt-1 break-all text-sm text-slate-500">
                  {selectedTutor.user.email}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedTutor.user.phone}
                </p>
              </div>

              <StatusBadge status={selectedTutor.status} />
            </div>

            <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 md:grid-cols-3">

              <div>
                <p className="text-xs font-medium uppercase text-slate-500">
                  Hourly rate
                </p>

                <p className="mt-2 font-semibold">
                  {currency} {selectedTutor.hourlyRate.toFixed(2)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase text-slate-500">
                  Service area
                </p>

                <p className="mt-2 font-semibold">
                  {selectedTutor.area}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase text-slate-500">
                  Application date
                </p>

                <p className="mt-2 font-semibold">
                  {selectedTutor.createdAt.toISOString().slice(0, 10)}
                </p>
              </div>

            </div>

            <div className="mt-6">
              <h4 className="font-semibold">
                Subjects
              </h4>

              <div className="mt-3 flex flex-wrap gap-2">
                {selectedTutor.subjects.map((subject) => (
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
              <h4 className="font-semibold">
                Biography
              </h4>

              <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-600">
                {selectedTutor.bio}
              </p>
            </div>

            <div className="mt-6">
              <h4 className="font-semibold">
                Education history
              </h4>

              <div className="mt-3 space-y-2">
                {selectedTutor.education.map((education) => (
                  <p
                    key={education.id}
                    className="rounded-lg bg-slate-50 p-3 text-sm"
                  >
                    <strong>{education.degree}</strong>
                    {" — "}
                    {education.institution}
                    {" · "}
                    {education.year}
                  </p>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h4 className="font-semibold">
                Private documents
              </h4>

              <p className="mt-1 text-xs text-slate-500">
                Download only on a trusted device.
                Treat uploaded files as untrusted.
              </p>

              <div className="mt-3 flex flex-wrap gap-3">
                {selectedTutor.documents.map((doc) => (
                  <a
                    key={doc.id}
                    href={`/api/admin/documents/${doc.id}`}
                    className="btn btn-secondary"
                  >
                    ↓ {doc.type}
                    {" · "}
                    {Math.ceil(doc.fileSize / 1024)} KB
                  </a>
                ))}
              </div>
            </div>

            {selectedTutor.status === "REJECTED" && (
              <div className="alert-error mt-6">
                <strong>Rejection reason:</strong>
                <p className="mt-2 whitespace-pre-wrap">
                  {selectedTutor.rejectReason}
                </p>
              </div>
            )}

            {selectedTutor.status === "PENDING" && (
              <div className="mt-7 border-t border-slate-200 pt-6">

                <form
                  action={reviewTutor}
                  className="mb-5"
                >
                  <input
                    type="hidden"
                    name="tutorId"
                    value={selectedTutor.userId}
                  />

                  <input
                    type="hidden"
                    name="decision"
                    value="APPROVED"
                  />

                  <button type="submit" className="btn">
                    ✓ Approve tutor
                  </button>
                </form>

                <form action={reviewTutor}>
                  <input
                    type="hidden"
                    name="tutorId"
                    value={selectedTutor.userId}
                  />

                  <input
                    type="hidden"
                    name="decision"
                    value="REJECTED"
                  />

                  <label>
                    Reason for rejection
                    <textarea
                      name="reason"
                      rows={3}
                      minLength={5}
                      maxLength={1000}
                      placeholder="Explain what is missing or incorrect."
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    className="btn btn-danger mt-4"
                  >
                    Reject application
                  </button>
                </form>
              </div>
            )}

            </article>
          </div>
        )}
        </>
      )}
    </div>
  );
}
