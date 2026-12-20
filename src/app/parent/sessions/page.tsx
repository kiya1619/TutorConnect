import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import ParentNavigation from "@/components/ParentNavigation";
import Link from "next/link";
import { Prisma } from "@prisma/client";
import { formatSessionDate } from "@/lib/session-dates";

export default async function ParentSessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ sessionId?: string; paymentId?: string }>;
}) {
  const parent = await requireRole("PARENT");
  const params = await searchParams;

  // A parent can view only approved records
  // for contracts belonging to their own family.
  const where = {
    status: "APPROVED" as const,

    contract: {
      parentId: parent.id,

      request: {
        parentId: parent.id,

        child: {
          parentId: parent.id,
        },
      },
    },
  };

  const [logs, totals, payments, paymentTotals] = await Promise.all([

    db.sessionLog.findMany({
      where,

      select: {
        id: true,
        date: true,
        hours: true,
        lessonTaught: true,
        billedAmount: true,

        contract: {
          select: {
            tutor: {
              select: {
                user: {
                  select: {
                    name: true,
                  },
                },
              },
            },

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
    }),

    db.sessionLog.aggregate({
      where,

      _sum: {
        hours: true,
        billedAmount: true,
      },

      _count: {
        _all: true,
      },
    }),

    db.parentPayment.findMany({
      where: { parentId: parent.id },
      orderBy: { paidAt: "desc" },
    }),

    db.parentPayment.aggregate({
      where: { parentId: parent.id },
      _sum: { amount: true },
    }),

  ]);

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  const totalCharges = totals._sum.billedAmount
    ? new Prisma.Decimal(totals._sum.billedAmount)
    : new Prisma.Decimal(0);
  const totalPaid = paymentTotals._sum.amount
    ? new Prisma.Decimal(paymentTotals._sum.amount)
    : new Prisma.Decimal(0);
  const selectedSession = logs.find((log) => log.id === params.sessionId) || null;
  const selectedPayment = payments.find((payment) => payment.id === params.paymentId) || null;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">

      <h1 className="mb-6 text-3xl font-bold">
        Session history
      </h1>

      <ParentNavigation />

      <div className="mb-7 grid grid-cols-2 gap-4 lg:grid-cols-4">

        <div className="card">
          <p className="text-sm text-slate-500">
            Approved sessions
          </p>

          <p className="mt-3 text-3xl font-bold">
            {totals._count._all}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Total approved hours
          </p>

          <p className="mt-3 text-3xl font-bold">
            {totals._sum.hours?.toFixed(2) || "0.00"}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Total approved charges
          </p>

          <p className="mt-3 break-words text-2xl font-bold text-teal-700">
            {currency}{" "}
            {totalCharges.toFixed(2)}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">Paid so far</p>
          <p className="mt-3 break-words text-2xl font-bold text-emerald-700">
            {currency} {totalPaid.toFixed(2)}
          </p>
        </div>


      </div>

      <div className="mb-7 grid gap-6 lg:grid-cols-2">
        <section className="card p-0">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold">Sessions attended</h2>
          </div>
          {logs.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No approved sessions yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {logs.map((log) => (
                <div key={log.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{log.contract.request.subject}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatSessionDate(log.date)} · {log.hours.toFixed(2)} hours · {log.contract.request.child.name}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <p className="font-bold text-teal-700">{currency} {log.billedAmount?.toFixed(2) || "0.00"}</p>
                    <Link href={`/parent/sessions?sessionId=${log.id}`} className="text-sm font-semibold text-teal-700 hover:text-teal-900">View details</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card p-0">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold">Payments made</h2>
          </div>
          {payments.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No payments recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {payments.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{payment.method}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatSessionDate(payment.paidAt)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <p className="font-bold text-emerald-700">{currency} {payment.amount.toFixed(2)}</p>
                    <Link href={`/parent/sessions?paymentId=${payment.id}`} className="text-sm font-semibold text-teal-700 hover:text-teal-900">View details</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>


      {selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">{selectedSession.contract.request.subject}</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedSession.contract.request.child.name}</p>
              </div>
              <Link href="/parent/sessions" aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-xl">×</Link>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4">
              <div><dt className="text-xs text-slate-500">Session date</dt><dd className="mt-1 font-semibold">{formatSessionDate(selectedSession.date)}</dd></div>
              <div><dt className="text-xs text-slate-500">Hours attended</dt><dd className="mt-1 font-semibold">{selectedSession.hours.toFixed(2)} hours</dd></div>
              <div><dt className="text-xs text-slate-500">Tutor</dt><dd className="mt-1 font-semibold">{selectedSession.contract.tutor.user.name}</dd></div>
              <div><dt className="text-xs text-slate-500">Charge</dt><dd className="mt-1 font-bold text-teal-700">{currency} {selectedSession.billedAmount?.toFixed(2) || "0.00"}</dd></div>
            </dl>

            <h3 className="mt-5 font-semibold">Lesson taught</h3>
            <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-600">{selectedSession.lessonTaught}</p>
          </section>
        </div>
      )}

      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section className="card max-h-[90vh] w-full max-w-lg overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div><h2 className="text-xl font-bold">Payment details</h2><p className="mt-1 text-sm text-slate-500">Manual payment record</p></div>
              <Link href="/parent/sessions" aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-xl">×</Link>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4">
              <div><dt className="text-xs text-slate-500">Amount paid</dt><dd className="mt-1 font-bold text-emerald-700">{currency} {selectedPayment.amount.toFixed(2)}</dd></div>
              <div><dt className="text-xs text-slate-500">Payment date</dt><dd className="mt-1 font-semibold">{formatSessionDate(selectedPayment.paidAt)}</dd></div>
              <div><dt className="text-xs text-slate-500">Method</dt><dd className="mt-1 font-semibold">{selectedPayment.method}</dd></div>
              <div><dt className="text-xs text-slate-500">Period</dt><dd className="mt-1 font-semibold">{selectedPayment.fromDate.toISOString().slice(0, 10)} – {selectedPayment.toDate.toISOString().slice(0, 10)}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-slate-500">Reference</dt><dd className="mt-1 font-semibold">{selectedPayment.reference || "Not provided"}</dd></div>
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}
