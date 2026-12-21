import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import TutorLogsTable from "@/components/TutorLogsTable";
import { formatSessionDate } from "@/lib/session-dates";
import type { SessionStatus } from "@prisma/client";

export default async function TutorLogsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    success?: string;
    date?: string;
    child?: string;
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

  const allLogs = await db.sessionLog.findMany({
    where: {
      contract: {
        tutorId: tutor.id,
      },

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
                  id: true,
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

  const statusLogs = selected
    ? allLogs.filter((log) => log.status === selected)
    : allLogs;

  const validDateFilter =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : "";

  const logs = statusLogs.filter((log) => {
    const dateValue = log.date.toISOString().slice(0, 10);
    const matchesDate =
      !validDateFilter || dateValue === validDateFilter;
    const matchesChild =
      !params.child ||
      log.contract.request.child.id === params.child;

    return matchesDate && matchesChild;
  });

  const children = [...new Map(
    statusLogs.map((log) => {
      const child = log.contract.request.child;
      return [child.id, child.name];
    })
  )].map(([id, name]) => ({ id, name }));

  const filterParams = [
    validDateFilter
      ? `date=${encodeURIComponent(validDateFilter)}`
      : "",
    params.child
      ? `child=${encodeURIComponent(params.child)}`
      : "",
  ].filter(Boolean).join("&");

  const statusHref = (status?: SessionStatus) =>
    `/tutor/logs?${[
      status ? `status=${status}` : "",
      filterParams,
    ].filter(Boolean).join("&")}`;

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
          href={statusHref()}
          className={
            !selected ? "btn" : "btn btn-secondary"
          }
        >
          All
        </Link>

        {statuses.map((status) => (
          <Link
            key={status}
            href={statusHref(status)}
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

      <form
        method="get"
        className="card mb-7 grid gap-4 md:grid-cols-[1fr_1fr_auto]"
      >
        {selected && (
          <input type="hidden" name="status" value={selected} />
        )}

        <label>
          Filter by date
          <input
            type="date"
            name="date"
            defaultValue={validDateFilter}
          />
        </label>

        <label>
          Filter by child
          <select name="child" defaultValue={params.child || ""}>
            <option value="">All children</option>
            {children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-end gap-2">
          <button type="submit" className="btn">
            Apply filters
          </button>

          <Link
            href={statusHref(selected)}
            className="btn btn-secondary"
          >
            Clear
          </Link>
        </div>
      </form>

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

      {logs.length > 0 && (
        <TutorLogsTable
          currency={currency}
          logs={logs.map((log) => ({
            id: log.id,
            date: formatSessionDate(log.date),
            hours: log.hours.toFixed(2),
            lesson: log.lessonTaught,
            extraNotes: log.extraNotes,
            approvalNote: log.approvalNote,
            status: log.status,
            earnings:
              log.status === "APPROVED" &&
              log.tutorAmount !== null
                ? log.tutorAmount.toFixed(2)
                : null,
            subject: log.contract.request.subject,
            childName: log.contract.request.child.name,
          }))}
        />
      )}
    </div>
  );
}
