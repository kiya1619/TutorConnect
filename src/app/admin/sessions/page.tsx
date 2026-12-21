import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import type { SessionStatus } from "@prisma/client";

import AdminSessionsTable from "@/components/AdminSessionsTable";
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

      {logs.length > 0 && (
        <AdminSessionsTable
          sessions={logs.map((log) => {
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

          return {
            id: log.id,
            subject: contract.request.subject,
            childName: contract.request.child.name,
            childGrade: contract.request.child.grade,
            tutorName: contract.tutor.user.name,
            tutorPhone: contract.tutor.user.phone,
            parentName: contract.parent.user.name,
            parentPhone: contract.parent.user.phone,
            date: formatSessionDate(log.date),
            hours: log.hours.toFixed(2),
            mode: contract.request.mode,
            status: log.status,
            schedule: contract.request.schedule,
            lesson: log.lessonTaught,
            extraNotes: log.extraNotes,
            approvalNote: log.approvalNote,
            currency,
            financialTitle:
              log.status === "APPROVED"
                ? "Recorded financial amounts"
                : log.status === "SUBMITTED"
                  ? "Financial preview on approval"
                  : undefined,
            rate: rate?.toFixed(2),
            commission: commission?.toFixed(2),
            billed: billed?.toFixed(2),
            tutorAmount: tutorAmount?.toFixed(2),
            adminAmount: adminAmount?.toFixed(2),
            approvedAt:
              log.approvedAt
                ? log.approvedAt.toISOString().slice(0, 10)
                : undefined,
            review:
              log.status === "SUBMITTED" ||
              log.status === "DISPUTED"
                ? (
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
                  )
                : null,
          };
          })}
        />
      )}
    </div>
  );
}
