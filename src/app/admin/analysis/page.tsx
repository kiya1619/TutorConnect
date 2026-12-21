import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import AnalysisCharts from "@/components/AnalysisCharts";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function validDate(value?: string) {
  if (!value || !datePattern.test(value)) {
    return "";
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
    ? value
    : "";
}

export default async function AdminAnalysisPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
  }>;
}) {
  await requireRole("ADMIN");

  const params = await searchParams;
  const from = validDate(params.from);
  const to = validDate(params.to);
  const invalidDate =
    Boolean(params.from && !from) ||
    Boolean(params.to && !to) ||
    Boolean(from && to && from > to);

  const dateFilter =
    !invalidDate && (from || to)
      ? {
          ...(from
            ? { gte: new Date(`${from}T00:00:00.000Z`) }
            : {}),
          ...(to
            ? { lte: new Date(`${to}T23:59:59.999Z`) }
            : {}),
        }
      : undefined;

  const approvedWhere = {
    status: "APPROVED" as const,
    ...(dateFilter ? { date: dateFilter } : {}),
  };

  const [
    summary,
    approvedSessions,
    contractCounts,
    tutorCounts,
    userCounts,
    ratingSummary,
    approvedLogs,
  ] = await Promise.all([
    db.sessionLog.aggregate({
      where: approvedWhere,
      _sum: {
        hours: true,
        billedAmount: true,
        tutorAmount: true,
        adminAmount: true,
      },
      _avg: {
        adminAmount: true,
      },
    }),
    db.sessionLog.count({ where: approvedWhere }),
    db.contract.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    db.tutor.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    db.user.groupBy({
      by: ["role"],
      _count: { _all: true },
    }),
    db.rating.aggregate({
      _avg: { stars: true },
      _count: { _all: true },
    }),
    db.sessionLog.findMany({
      where: approvedWhere,
      select: {
        date: true,
        adminAmount: true,
        contract: {
          select: {
            tutor: {
              select: {
                user: {
                  select: { name: true },
                },
              },
            },
          },
        },
      },
      orderBy: { date: "asc" },
    }),
  ]);

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  const commission =
    summary._sum.adminAmount?.toNumber() || 0;
  const billed =
    summary._sum.billedAmount?.toNumber() || 0;
  const tutorEarnings =
    summary._sum.tutorAmount?.toNumber() || 0;
  const approvedHours =
    summary._sum.hours?.toNumber() || 0;
  const averageCommission =
    summary._avg.adminAmount?.toNumber() || 0;
  const commissionRate =
    billed > 0 ? (commission / billed) * 100 : 0;

  const countFor = (
    rows: { status?: string; role?: string; _count: { _all: number } }[],
    value: string
  ) =>
    rows.find((row) =>
      row.status === value || row.role === value
    )?._count._all || 0;

  const tutorMap = new Map<string, number>();
  const monthMap = new Map<string, number>();

  approvedLogs.forEach((log) => {
    if (!log.adminAmount) {
      return;
    }

    const amount = log.adminAmount.toNumber();
    const tutorName = log.contract.tutor.user.name;
    const month = log.date.toISOString().slice(0, 7);

    tutorMap.set(
      tutorName,
      (tutorMap.get(tutorName) || 0) + amount
    );
    monthMap.set(
      month,
      (monthMap.get(month) || 0) + amount
    );
  });

  const topTutors = [...tutorMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const monthlyCommission = [...monthMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]));

  const platformData = [
    {
      name: "Parents",
      value: countFor(userCounts, "PARENT"),
    },
    {
      name: "Tutors",
      value: countFor(userCounts, "TUTOR"),
    },
    {
      name: "Active contracts",
      value: countFor(contractCounts, "ACTIVE"),
    },
    {
      name: "Total contracts",
      value: contractCounts.reduce(
        (total, item) => total + item._count._all,
        0
      ),
    },
  ];

  const applicationData = ["PENDING", "APPROVED", "REJECTED"]
    .map((status) => ({
      name:
        status.charAt(0) + status.slice(1).toLowerCase(),
      value: countFor(tutorCounts, status),
    }));

  const contractData = ["ACTIVE", "CANCELLED", "COMPLETED"]
    .map((status) => ({
      name:
        status.charAt(0) + status.slice(1).toLowerCase(),
      value: countFor(contractCounts, status),
    }));

  const periodLabel =
    from || to
      ? `${from || "Beginning"} → ${to || "Today"}`
      : "All time";

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <Link
        href="/admin"
        className="font-semibold text-teal-700"
      >
        ← Admin dashboard
      </Link>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
            Analysis report
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Commission & platform metrics
          </h1>

          <p className="mt-2 text-slate-500">
            {periodLabel}
          </p>
        </div>

        <form
          method="get"
          className="card grid gap-4 sm:grid-cols-[1fr_1fr_auto]"
        >
          <label>
            From date
            <input
              type="date"
              name="from"
              defaultValue={from}
            />
          </label>

          <label>
            To date
            <input
              type="date"
              name="to"
              defaultValue={to}
            />
          </label>

          <div className="flex items-end gap-2">
            <button type="submit" className="btn">
              Apply
            </button>

            <Link
              href="/admin/analysis"
              className="btn btn-secondary"
            >
              Clear
            </Link>
          </div>
        </form>
      </div>

      {invalidDate && (
        <div className="alert-error mt-6">
          Enter valid dates and make sure the start date is before the end date.
        </div>
      )}

      <section className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card border border-teal-200 bg-teal-50">
          <p className="text-sm text-teal-800">Commission earned</p>
          <p className="mt-3 text-3xl font-bold text-teal-800">
            {currency} {commission.toFixed(2)}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">Total billed</p>
          <p className="mt-3 text-2xl font-bold">
            {currency} {billed.toFixed(2)}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">Tutor earnings</p>
          <p className="mt-3 text-2xl font-bold text-teal-700">
            {currency} {tutorEarnings.toFixed(2)}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">Approved hours</p>
          <p className="mt-3 text-3xl font-bold">
            {approvedHours.toFixed(2)}
          </p>
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card">
          <p className="text-sm text-slate-500">Approved sessions</p>
          <p className="mt-3 text-2xl font-bold">{approvedSessions}</p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">Average commission/session</p>
          <p className="mt-3 text-2xl font-bold">
            {currency} {averageCommission.toFixed(2)}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">Commission rate</p>
          <p className="mt-3 text-2xl font-bold">
            {commissionRate.toFixed(2)}%
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">Average tutor rating</p>
          <p className="mt-3 text-2xl font-bold">
            {ratingSummary._avg.stars?.toFixed(1) || "0.0"} / 5
          </p>
        </div>
      </section>

      <AnalysisCharts
        currency={currency}
        commission={commission}
        billed={billed}
        tutorEarnings={tutorEarnings}
        approvedHours={approvedHours}
        approvedSessions={approvedSessions}
        averageCommission={averageCommission}
        commissionRate={commissionRate}
        averageRating={
          ratingSummary._avg.stars || 0
        }
        platformData={platformData}
        applicationData={applicationData}
        contractData={contractData}
        topTutors={topTutors.map(([name, value]) => ({
          name,
          value,
        }))}
        monthlyCommission={monthlyCommission.map(
          ([name, value]) => ({ name, value })
        )}
      />

      <p className="mt-6 text-sm text-slate-500">
        {ratingSummary._count._all} submitted ratings.
        Hover or tap chart points for details.
      </p>
    </div>
  );
}
