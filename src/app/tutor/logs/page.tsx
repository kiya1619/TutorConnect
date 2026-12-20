import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import SessionBadge from "@/components/SessionBadge";
import { formatSessionDate } from "@/lib/session-dates";
import type { SessionStatus } from "@prisma/client";

export default async function TutorLogsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    success?: string;
  }>;
}) {
  const tutor = await requireRole("TUTOR");

  const params = await searchParams;

  const statuses: SessionStatus[] = [
    "SUBMITTED",
    "APPROVED",
    "DISPUTED",
    "REJECTED",
  ];

  const selected = statuses.find(
    (status) => status === params.status
  );

  const logs = await db.sessionLog.findMany({
    where: {
      contract: {
        tutorId: tutor.id,
      },

      ...(selected ? { status: selected } : {}),
    },

    select: {
      id: true,
      date: true,
      hours: true,
      lessonTaught: true,
      extraNotes: true,
      approvalNote: true,
      status: true,
      tutorAmount: true,

      contract: {
        select: {
          request: {
            select: {
              subject: true,

              child: {
                select: {
                  name: true,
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
  });

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">

      <div className="mb-7">
        <h1 className="text-3xl font-bold">
          My session logs
        </h1>

        <p className="mt-2 text-slate-500">
          Track your lessons and approval status.
        </p>
      </div>

      <nav className="mb-7 flex flex-wrap gap-2">

        <Link
          href="/tutor/logs"
          className={
            !selected ? "btn" : "btn btn-secondary"
          }
        >
          All
        </Link>

        {statuses.map((status) => (
          <Link
            key={status}
            href={`/tutor/logs?status=${status}`}
            className={
              selected === status
                ? "btn"
                : "btn btn-secondary"
            }
          >
            {status.charAt(0) +
              status.slice(1).toLowerCase()}
          </Link>
        ))}

      </nav>

      {logs.length === 0 && (
        <section className="card text-center">

          <h2 className="text-xl font-bold">
            No sessions found
          </h2>

          <Link
            href="/tutor/log"
            className="btn mt-5"
          >
            Log a session
          </Link>

        </section>
      )}

      <div className="space-y-5">

        {logs.map((log) => (
          <article key={log.id} className="card">

            <div className="flex flex-wrap items-start justify-between gap-4">

              <div>
                <h2 className="text-xl font-bold">
                  {log.contract.request.subject}
                </h2>

                <p className="mt-2 text-slate-500">
                  {log.contract.request.child.name}
                </p>
              </div>

              <SessionBadge status={log.status} />

            </div>

            <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-5 md:grid-cols-3">

              <div>
                <p className="text-sm text-slate-500">
                  Date
                </p>

                <p className="mt-1 font-semibold">
                  {formatSessionDate(log.date)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Hours
                </p>

                <p className="mt-1 font-semibold">
                  {log.hours.toFixed(2)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Approved earnings
                </p>

                <p className="mt-1 font-bold text-teal-700">
                  {log.status === "APPROVED" &&
                   log.tutorAmount !== null
                    ? `${currency} ${log.tutorAmount.toFixed(2)}`
                    : "—"}
                </p>
              </div>

            </div>

            <h3 className="mt-6 font-semibold">
              Lesson taught
            </h3>

            <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-600">
              {log.lessonTaught}
            </p>

            {log.extraNotes && (
              <div className="mt-4">
                <h3 className="font-semibold">
                  Additional notes
                </h3>

                <p className="mt-2 whitespace-pre-wrap text-slate-600">
                  {log.extraNotes}
                </p>
              </div>
            )}

            {log.approvalNote &&
              (
                log.status === "DISPUTED" ||
                log.status === "REJECTED"
              ) && (
                <div className="mt-5 rounded-xl bg-amber-50 p-5 text-amber-900">

                  <p className="font-semibold">
                    Administrator feedback
                  </p>

                  <p className="mt-2 whitespace-pre-wrap">
                    {log.approvalNote}
                  </p>

                </div>
            )}

          </article>
        ))}

      </div>
    </div>
  );
}
