import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { markPayoutPaid, recordParentPayment } from "@/actions/finance";
import PayoutPreviewForm from "@/components/PayoutPreviewForm";

export default async function AdminFinancePage({
  searchParams,
}: {
  searchParams: Promise<{
    success?: string;
    error?: string;
    modal?: string;
    payoutId?: string;
    paymentId?: string;
  }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;

  const [tutors, parents, payouts, payments] = await Promise.all([
    db.tutor.findMany({
      where: { status: "APPROVED", user: { status: "ACTIVE" } },
      include: { user: { select: { name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
    db.parent.findMany({
      include: { user: { select: { name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
    db.payout.findMany({
      include: {
        tutor: { include: { user: { select: { name: true } } } },
        sessions: {
          orderBy: { date: "desc" },
          select: {
            id: true,
            date: true,
            hours: true,
            tutorAmount: true,
            contract: { select: { request: { select: { subject: true, child: { select: { name: true } } } } } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    db.parentPayment.findMany({
      include: { parent: { include: { user: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const currency = process.env.DEFAULT_CURRENCY || "ETB";
  const unpaidPayouts = payouts.filter((payout) => payout.status === "CREATED");
  const paidPayouts = payouts.filter((payout) => payout.status === "PAID");
  const selectedPayout = payouts.find((payout) => payout.id === params.payoutId) || null;
  const selectedPayment = payments.find((payment) => payment.id === params.paymentId) || null;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <Link href="/admin" className="font-semibold text-teal-700">← Admin dashboard</Link>
      <h1 className="mt-5 text-3xl font-bold">Salary, Payouts & Parent Billing</h1>

      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/admin/finance?modal=payout" className="btn">Create tutor payout</Link>
        <Link href="/admin/finance?modal=payment" className="btn btn-secondary">Record parent payment</Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card"><p className="text-sm text-slate-500">Payout records</p><p className="mt-2 text-2xl font-bold">{payouts.length}</p></div>
        <div className="card border border-amber-200 bg-amber-50"><p className="text-sm text-amber-800">Awaiting payout</p><p className="mt-2 text-2xl font-bold text-amber-700">{unpaidPayouts.length}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Paid payouts</p><p className="mt-2 text-2xl font-bold text-emerald-700">{paidPayouts.length}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Payment records</p><p className="mt-2 text-2xl font-bold">{payments.length}</p></div>
      </div>

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-2">
        <section className="card p-0">
          <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold">Tutor payouts</h2></div>
          {payouts.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No payouts created yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {payouts.map((payout) => (
                <div key={payout.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0"><p className="truncate font-semibold">{payout.tutor.user.name}</p><p className="mt-1 text-xs text-slate-500">{payout.totalHours.toFixed(2)} hours</p></div>
                  <div className="flex shrink-0 items-center gap-3"><p className="font-bold text-teal-700">{currency} {payout.tutorAmount.toFixed(2)}</p><Link href={`/admin/finance?payoutId=${payout.id}`} className="text-sm font-semibold text-teal-700 hover:text-teal-900">View details</Link></div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card p-0">
          <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold">Parent payments</h2></div>
          {payments.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No manual payments recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {payments.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0"><p className="truncate font-semibold">{payment.parent.user.name}</p><p className="mt-1 truncate text-xs text-slate-500">{payment.method}</p></div>
                  <div className="flex shrink-0 items-center gap-3"><p className="font-bold text-teal-700">{currency} {payment.amount.toFixed(2)}</p><Link href={`/admin/finance?paymentId=${payment.id}`} className="text-sm font-semibold text-teal-700 hover:text-teal-900">View details</Link></div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {params.modal === "payout" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section className="card max-h-[90vh] w-full max-w-lg overflow-y-auto">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Create tutor payout</h2><Link href="/admin/finance" aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-xl">×</Link></div>
            <PayoutPreviewForm tutors={tutors.map((tutor) => ({ id: tutor.userId, name: tutor.user.name }))} currency={currency} />
          </section>
        </div>
      )}

      {params.modal === "payment" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section className="card max-h-[90vh] w-full max-w-lg overflow-y-auto">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Record parent payment</h2><Link href="/admin/finance" aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-xl">×</Link></div>
            <form action={recordParentPayment} className="mt-5 space-y-4"><label>Parent<select name="parentId" required><option value="" disabled>Select parent</option>{parents.map((parent) => <option key={parent.userId} value={parent.userId}>{parent.user.name}</option>)}</select></label><div className="grid gap-4 sm:grid-cols-2"><label>From date<input name="fromDate" type="date" required /></label><label>To date<input name="toDate" type="date" required /></label></div><div className="grid gap-4 sm:grid-cols-2"><label>Amount ({currency})<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Method<input name="method" placeholder="Cash, bank transfer..." required /></label></div><label>Reference<input name="reference" placeholder="Receipt or transaction reference" /></label><button className="btn" type="submit">Record payment</button></form>
          </section>
        </div>
      )}

      {selectedPayout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section className="card max-h-[90vh] w-full max-w-lg overflow-y-auto">
            <div className="flex items-center justify-between"><div><h2 className="text-xl font-bold">Payout details</h2><p className="mt-1 text-sm text-slate-500">{selectedPayout.tutor.user.name}</p></div><Link href="/admin/finance" aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-xl">×</Link></div>
            <dl className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4"><div><dt className="text-xs text-slate-500">Period</dt><dd className="mt-1 font-semibold">{selectedPayout.fromDate.toISOString().slice(0, 10)} – {selectedPayout.toDate.toISOString().slice(0, 10)}</dd></div><div><dt className="text-xs text-slate-500">Hours</dt><dd className="mt-1 font-semibold">{selectedPayout.totalHours.toFixed(2)}</dd></div><div><dt className="text-xs text-slate-500">Tutor amount</dt><dd className="mt-1 font-bold text-teal-700">{currency} {selectedPayout.tutorAmount.toFixed(2)}</dd></div><div><dt className="text-xs text-slate-500">Status</dt><dd className="mt-1 font-semibold">{selectedPayout.status}</dd></div></dl>
            <section className="mt-5">
              <h3 className="font-bold text-slate-900">Sessions included in this payout</h3>
              {selectedPayout.sessions.length === 0 ? <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No session details are linked to this payout.</p> : <div className="mt-3 max-h-64 overflow-auto rounded-xl border border-slate-200"><table className="w-full min-w-[440px] text-left text-sm"><thead className="sticky top-0 bg-slate-100 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2.5">Learner / subject</th><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Hours</th><th className="px-3 py-2.5">Tutor amount</th></tr></thead><tbody className="divide-y divide-slate-100">{selectedPayout.sessions.map((session) => <tr key={session.id}><td className="px-3 py-2.5"><p className="font-semibold text-slate-800">{session.contract.request.child.name}</p><p className="text-xs text-slate-500">{session.contract.request.subject}</p></td><td className="whitespace-nowrap px-3 py-2.5">{session.date.toISOString().slice(0, 10)}</td><td className="px-3 py-2.5">{session.hours.toFixed(2)}</td><td className="whitespace-nowrap px-3 py-2.5 font-semibold text-teal-700">{currency} {(session.tutorAmount || 0).toFixed(2)}</td></tr>)}</tbody></table></div>}
            </section>
            {selectedPayout.status === "CREATED" && <form action={markPayoutPaid} className="mt-5 flex flex-wrap items-end gap-3"><input type="hidden" name="payoutId" value={selectedPayout.id} /><label className="min-w-52 flex-1">Payment method<input name="method" placeholder="Cash or bank" required /></label><button className="btn" type="submit">Mark paid</button></form>}
          </section>
        </div>
      )}

      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section className="card max-h-[90vh] w-full max-w-lg overflow-y-auto">
            <div className="flex items-center justify-between"><div><h2 className="text-xl font-bold">Payment details</h2><p className="mt-1 text-sm text-slate-500">{selectedPayment.parent.user.name}</p></div><Link href="/admin/finance" aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-xl">×</Link></div>
            <dl className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4"><div><dt className="text-xs text-slate-500">Amount</dt><dd className="mt-1 font-bold text-teal-700">{currency} {selectedPayment.amount.toFixed(2)}</dd></div><div><dt className="text-xs text-slate-500">Method</dt><dd className="mt-1 font-semibold">{selectedPayment.method}</dd></div><div><dt className="text-xs text-slate-500">Period</dt><dd className="mt-1 font-semibold">{selectedPayment.fromDate.toISOString().slice(0, 10)} – {selectedPayment.toDate.toISOString().slice(0, 10)}</dd></div><div><dt className="text-xs text-slate-500">Reference</dt><dd className="mt-1 font-semibold">{selectedPayment.reference || "Not provided"}</dd></div></dl>
          </section>
        </div>
      )}
    </div>
  );
}
