import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import type { SessionStatus } from "@prisma/client";

import AdminSessionsTable from "@/components/AdminSessionsTable";
import SessionReviewForm from "@/components/SessionReviewForm";
import SessionRangeApprovalPanel from "@/components/SessionRangeApprovalPanel";
import PdfExportButton from "@/components/PdfExportButton";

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
    count?: string;
    tutorId?: string;
    fromDate?: string;
    toDate?: string;
  }>;
}) {
  await requireRole("ADMIN");

  const params = await searchParams;
  const validDate = (value?: string) => Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime()));
  const validRange = validDate(params.fromDate) && validDate(params.toDate) && params.fromDate! <= params.toDate!;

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

  const [logs, counts, summary, tutors] =
    await Promise.all([

      params.tutorId
        ? db.sessionLog.findMany({
        where: {
          status: selected,
          contract: { tutorId: params.tutorId },
          ...(validRange ? {
            date: {
              gte: new Date(`${params.fromDate}T00:00:00.000Z`),
              lte: new Date(`${params.toDate}T00:00:00.000Z`),
            },
          } : {}),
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
      })
        : Promise.resolve([]),

      db.sessionLog.groupBy({
        by: ["status"],

        where: params.tutorId
          ? { contract: { tutorId: params.tutorId } }
          : { id: "__no_selected_tutor__" },

        _count: {
          _all: true,
        },
      }),

      db.sessionLog.aggregate({
        where: {
          status: "APPROVED",
          ...(params.tutorId
            ? { contract: { tutorId: params.tutorId } }
            : { id: "__no_selected_tutor__" }),
        },

        _sum: {
          hours: true,
          billedAmount: true,
          tutorAmount: true,
          adminAmount: true,
        },
      }),

      db.tutor.findMany({
        where: {
          status: "APPROVED",
          user: { role: "TUTOR", status: "ACTIVE" },
        },
        select: { userId: true, user: { select: { name: true } } },
        orderBy: { user: { name: "asc" } },
      }),

    ]);

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  const today = platformToday();
  const selectedTutor = tutors.find((tutor) => tutor.userId === params.tutorId);
  const approvedRangeLogs = params.success === "range-approved" && validRange
    ? await db.sessionLog.findMany({
        where: {
          status: "APPROVED",
          date: {
            gte: new Date(`${params.fromDate}T00:00:00.000Z`),
            lte: new Date(`${params.toDate}T00:00:00.000Z`),
          },
          ...(params.tutorId ? { contract: { tutorId: params.tutorId } } : {}),
        },
        select: {
          contractId: true,
          contract: {
            select: {
              parent: { select: { user: { select: { name: true } } } },
              request: { select: { child: { select: { name: true } } } },
            },
          },
        },
      })
    : [];
  const approvedReportTargets = [...new Map(approvedRangeLogs.map((log) => [log.contractId, {
    contractId: log.contractId,
    parent: log.contract.parent.user.name,
    child: log.contract.request.child.name,
  }])).values()];

  const successMessage = params.success === "range-approved"
    ? `${params.count || "Selected"} session logs and their calculated amounts were approved.`
    : params.success
      ? "Session review saved. Financial snapshots were recorded where applicable."
      : "";
  const errorMessage = params.error === "range-confirmation"
    ? "Confirm that you reviewed the logs and amounts before approving the range."
    : params.error === "range-empty"
      ? "No eligible submitted logs were found in that date range."
      : params.error === "conflict"
        ? "Another administrator changed a log. Refresh and preview the range again."
        : "";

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
          Review session logs and approve calculated charges and tutor earnings, individually or by date range.
        </p>

      </div>

      {successMessage && <p role="status" className="alert-success mb-5">{successMessage}</p>}
      {errorMessage && <p role="alert" className="alert-error mb-5">{errorMessage}</p>}

      <SessionRangeApprovalPanel
        tutors={tutors.map((tutor) => ({ id: tutor.userId, name: tutor.user.name }))}
        currency={currency}
      />

      {params.success === "range-approved" && approvedReportTargets.length > 0 && (
        <section className="card mb-7">
          <h2 className="text-lg font-bold text-slate-950">Export approved family reports</h2>
          <p className="mt-1 text-sm text-slate-500">Download one report per family for the approved range.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {approvedReportTargets.map((target) => {
              const query = new URLSearchParams({
                fromDate: params.fromDate!,
                toDate: params.toDate!,
                contractId: target.contractId,
                status: "APPROVED",
              });
              return <PdfExportButton key={target.contractId} href={`/api/admin/session-report?${query.toString()}`}>PDF for {target.parent} · {target.child}</PdfExportButton>;
            })}
          </div>
        </section>
      )}

      <section className="card mb-7">
        <h2 className="text-lg font-bold text-slate-950">Choose a tutor</h2>
        <p className="mt-1 text-sm text-slate-500">Select a tutor to load their session logs.</p>
        <form method="get" action="/admin/sessions" className="mt-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="status" value={selected} />
          <label className="min-w-64 flex-1">Tutor
            <select name="tutorId" defaultValue={selectedTutor?.userId ?? ""} required>
              <option value="" disabled>Select a tutor</option>
              {tutors.map((tutor) => <option key={tutor.userId} value={tutor.userId}>{tutor.user.name}</option>)}
            </select>
          </label>
          <button type="submit" className="btn">View sessions</button>
        </form>
        {selectedTutor && <p className="mt-3 text-sm font-semibold text-teal-800">Showing sessions for {selectedTutor.user.name}</p>}
      </section>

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
              href={`/admin/sessions?status=${status}${params.tutorId ? `&tutorId=${encodeURIComponent(params.tutorId)}` : ""}`}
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

      {!selectedTutor && (
        <section className="card py-14 text-center">
          <h2 className="text-xl font-bold">Select a tutor to view session logs</h2>
          <p className="mt-3 text-slate-500">Their sessions will appear here after you choose them above.</p>
        </section>
      )}

      {selectedTutor && logs.length === 0 && (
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
