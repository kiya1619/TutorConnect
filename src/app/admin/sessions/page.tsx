import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import type { SessionStatus } from "@prisma/client";

import SessionBadge from "@/components/SessionBadge";
import SessionReviewForm from "@/components/SessionReviewForm";

import {
  platformToday,
  formatSessionDate,
} from "@/lib/session-dates";

import {
  calculateSessionMoney,
} from "@/lib/session-money";

export default async function AdminSessionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    success?: string;
    error?: string;
  }>;
}) {
  await requireRole("ADMIN");

  const params = await searchParams;

  const statuses: SessionStatus[] = [
    "SUBMITTED",
    "APPROVED",
    "DISPUTED",
    "REJECTED",
  ];

  const selected =
    statuses.find(
      (status) => status === params.status
    ) || "SUBMITTED";

  const [logs, counts, summary] =
    await Promise.all([

      db.sessionLog.findMany({
        where: {
          status: selected,
        },

        include: {
          contract: {
            select: {
              hourlyRate: true,
              commissionPercent: true,
              startDate: true,
              endDate: true,

              tutor: {
                select: {
                  user: {
                    select: {
                      name: true,
                      phone: true,
                    },
                  },
                },
              },

              parent: {
                select: {
                  user: {
                    select: {
                      name: true,
                      phone: true,
                    },
                  },
                },
              },

              request: {
                select: {
                  subject: true,
                  mode: true,
                  schedule: true,

                  child: {
                    select: {
                      name: true,
                      grade: true,
                    },
                  },
                },
              },
            },
          },
        },

        orderBy: [
          { date: "desc" },
          { createdAt: "desc" },
        ],
      }),

      db.sessionLog.groupBy({
        by: ["status"],

        _count: {
          _all: true,
        },
      }),

      db.sessionLog.aggregate({
        where: {
          status: "APPROVED",
        },

        _sum: {
          hours: true,
          billedAmount: true,
          tutorAmount: true,
          adminAmount: true,
        },
      }),

    ]);

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  const today = platformToday();

  const messages: Record<string, string> = {
    approved:
      "Session approved. Financial snapshots saved.",
    disputed:
      "Session marked as disputed.",
    rejected:
      "Session rejected. No charges were generated.",
    corrected:
      "Correction saved. Review and approve the corrected session.",
  };

  const errors: Record<string, string> = {
    invalid:
      "Check the submitted information.",
    unavailable:
      "This session is unavailable.",
    reviewed:
      "This session has already been reviewed or changed.",
    conflict:
      "Another administrator changed the record. Refresh and try again.",
    reason:
      "A reason is required for this decision.",
    confirmation:
      "Confirm the session with the parent before approving.",
    date:
      "The session date or contract is not eligible.",
    hours:
      "A tutor cannot log over 24 hours on one date.",
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">

      <div className="mb-7">

        <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
          Administration
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Session reviews
        </h1>

        <p className="mt-3 text-slate-500">
          Confirm teaching hours before recording
          charges and tutor earnings.
        </p>

      </div>

      <section className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <div className="card">
          <p className="text-sm text-slate-500">
            Approved hours
          </p>

          <p className="mt-3 text-2xl font-bold">
            {summary._sum.hours?.toFixed(2) || "0.00"}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Total billed
          </p>

          <p className="mt-3 break-words text-xl font-bold">
            {currency}{" "}
            {summary._sum.billedAmount?.toFixed(2) || "0.00"}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Tutor earnings
          </p>

          <p className="mt-3 break-words text-xl font-bold text-teal-700">
            {currency}{" "}
            {summary._sum.tutorAmount?.toFixed(2) || "0.00"}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Commission earned
          </p>

          <p className="mt-3 break-words text-xl font-bold text-blue-700">
            {currency}{" "}
            {summary._sum.adminAmount?.toFixed(2) || "0.00"}
          </p>
        </div>

      </section>

      <p className="mb-6 text-xs text-slate-500">
        All-time approved amounts. These figures are
        not proof of collection or payment.
      </p>

      <nav className="mb-7 flex flex-wrap gap-2">

        {statuses.map((status) => {
          const count =
            counts.find(
              (item) => item.status === status
            )?._count._all || 0;

          return (
            <Link
              key={status}
              href={`/admin/sessions?status=${status}`}
              className={
                selected === status
                  ? "btn"
                  : "btn btn-secondary"
              }
            >
              {status.charAt(0) +
                status.slice(1).toLowerCase()}
              {" "}({count})
            </Link>
          );
        })}

      </nav>

      {logs.length === 0 && (
        <section className="card py-14 text-center">

          <h2 className="text-xl font-bold">
            No sessions found
          </h2>

          <p className="mt-3 text-slate-500">
            There are no sessions in this category.
          </p>

        </section>
      )}

      <div className="space-y-7">

        {logs.map((log) => {
          const contract = log.contract;

          const preview =
            log.status === "SUBMITTED"
              ? calculateSessionMoney(
                  log.hours,
                  contract.hourlyRate,
                  contract.commissionPercent
                )
              : null;

          const rate =
            log.status === "APPROVED"
              ? log.rateSnapshot
              : contract.hourlyRate;

          const commission =
            log.status === "APPROVED"
              ? log.commissionSnapshot
              : contract.commissionPercent;

          const billed =
            log.status === "APPROVED"
              ? log.billedAmount
              : preview?.billedAmount;

          const tutorAmount =
            log.status === "APPROVED"
              ? log.tutorAmount
              : preview?.tutorAmount;

          const adminAmount =
            log.status === "APPROVED"
              ? log.adminAmount
              : preview?.adminAmount;

          const end = contract.endDate
            ? formatSessionDate(contract.endDate)
            : today;

          return (
            <article key={log.id} className="card">

              <div className="flex flex-wrap items-start justify-between gap-5">

                <div>

                  <h2 className="text-2xl font-bold">
                    {contract.request.subject}
                  </h2>

                  <p className="mt-2 text-slate-500">
                    {contract.request.child.name}
                    {" · "}
                    {contract.request.child.grade}
                  </p>

                </div>

                <SessionBadge status={log.status} />

              </div>

              <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 sm:grid-cols-2 lg:grid-cols-4">

                <div>
                  <p className="text-sm text-slate-500">
                    Tutor
                  </p>

                  <p className="mt-2 font-semibold">
                    {contract.tutor.user.name}
                  </p>

                  <p className="mt-1 text-sm">
                    {contract.tutor.user.phone}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Parent
                  </p>

                  <p className="mt-2 font-semibold">
                    {contract.parent.user.name}
                  </p>

                  <a
                    href={`tel:${contract.parent.user.phone}`}
                    className="mt-1 block font-semibold text-teal-700"
                  >
                    {contract.parent.user.phone}
                  </a>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Teaching date
                  </p>

                  <p className="mt-2 font-semibold">
                    {formatSessionDate(log.date)}
                  </p>

                  <p className="mt-1 text-sm">
                    {contract.request.mode}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Hours taught
                  </p>

                  <p className="mt-2 text-2xl font-bold">
                    {log.hours.toFixed(2)}
                  </p>
                </div>

              </div>

              <div className="mt-6">

                <h3 className="font-semibold">
                  Preferred schedule
                </h3>

                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-500">
                  {contract.request.schedule}
                </p>

              </div>

              <div className="mt-6">

                <h3 className="font-semibold">
                  Lesson taught
                </h3>

                <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-600">
                  {log.lessonTaught}
                </p>

              </div>

              {log.extraNotes && (
                <div className="mt-5">

                  <h3 className="font-semibold">
                    Tutor notes
                  </h3>

                  <p className="mt-2 whitespace-pre-wrap text-slate-600">
                    {log.extraNotes}
                  </p>

                </div>
              )}

              {log.approvalNote && (
                <div className="mt-5 rounded-xl bg-blue-50 p-4 text-blue-900">

                  <p className="font-semibold">
                    Review note
                  </p>

                  <p className="mt-2 whitespace-pre-wrap">
                    {log.approvalNote}
                  </p>

                </div>
              )}

              {(
                log.status === "APPROVED" ||
                log.status === "SUBMITTED"
              ) && (
                <section className="mt-6 rounded-xl border border-teal-100 bg-teal-50 p-5">

                  <h3 className="font-bold text-teal-900">
                    {log.status === "APPROVED"
                      ? "Recorded financial amounts"
                      : "Financial preview on approval"}
                  </h3>

                  <p className="mt-2 text-sm text-teal-800">
                    Hourly rate: {currency}{" "}
                    {rate?.toFixed(2)}
                    {" · "}
                    Commission: {commission?.toFixed(2)}%
                  </p>

                  <div className="mt-5 grid gap-5 md:grid-cols-3">

                    <div>
                      <p className="text-sm text-teal-800">
                        Parent charge
                      </p>

                      <p className="mt-2 text-lg font-bold">
                        {currency} {billed?.toFixed(2)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-teal-800">
                        Tutor earnings
                      </p>

                      <p className="mt-2 text-lg font-bold">
                        {currency} {tutorAmount?.toFixed(2)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-teal-800">
                        Admin commission
                      </p>

                      <p className="mt-2 text-lg font-bold">
                        {currency} {adminAmount?.toFixed(2)}
                      </p>
                    </div>

                  </div>

                </section>
              )}

              {(
                log.status === "SUBMITTED" ||
                log.status === "DISPUTED"
              ) && (
                <SessionReviewForm
                  logId={log.id}
                  status={log.status}
                  date={formatSessionDate(log.date)}
                  hours={log.hours.toFixed(2)}
                  lesson={log.lessonTaught}
                  minimumDate={
                    formatSessionDate(contract.startDate)
                  }
                  maximumDate={
                    end < today ? end : today
                  }
                />
              )}

              {log.approvedAt && (
                <p className="mt-5 text-xs text-slate-500">
                  Approved on{" "}
                  {log.approvedAt.toISOString().slice(0, 10)}
                </p>
              )}

            </article>
          );
        })}

      </div>
    </div>
  );
}
