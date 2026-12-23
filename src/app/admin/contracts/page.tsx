import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import AdminContractsTable from "@/components/AdminContractsTable";

export default async function AdminContractsPage() {
  await requireRole("ADMIN");

  const contracts = await db.contract.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      request: {
        select: {
          subject: true,
          schedule: true,
          mode: true,
          child: { select: { name: true, grade: true } },
        },
      },
      tutor: { select: { user: { select: { name: true, phone: true } } } },
      parent: { select: { user: { select: { name: true, phone: true } } } },
    },
  });

  const currency = process.env.DEFAULT_CURRENCY || "USD";
  const activeCount = contracts.filter((contract) => contract.status === "ACTIVE").length;

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:py-10">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-7 text-white shadow-xl sm:p-10">
        <div aria-hidden="true" className="absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-teal-300">Administration · Agreements</p><h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Contract management</h1><p className="mt-3 max-w-2xl leading-7 text-slate-300">Review active and past tutoring agreements, adjust start dates, and manage contract status.</p></div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 backdrop-blur-sm"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">All contracts</p><p className="mt-1 text-3xl font-bold">{contracts.length}</p><p className="mt-1 text-xs text-teal-200">{activeCount} active</p></div>
        </div>
      </section>

      {contracts.length === 0 ? (
        <div className="mt-7 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-slate-600">No contracts have been created yet.</div>
      ) : (
        <AdminContractsTable
          currency={currency}
          contracts={contracts.map((contract) => {
            const adminShare = contract.hourlyRate.mul(contract.commissionPercent).div(100).toDecimalPlaces(2);
            const tutorShare = contract.hourlyRate.minus(adminShare);
            return {
              id: contract.id,
              subject: contract.request.subject,
              childName: contract.request.child.name,
              childGrade: contract.request.child.grade,
              tutorName: contract.tutor.user.name,
              tutorPhone: contract.tutor.user.phone,
              parentName: contract.parent.user.name,
              parentPhone: contract.parent.user.phone,
              status: contract.status,
              mode: contract.request.mode,
              schedule: contract.request.schedule,
              startDate: contract.startDate.toISOString().slice(0, 10),
              endDate: contract.endDate?.toISOString().slice(0, 10) || null,
              createdDate: contract.createdAt.toISOString().slice(0, 10),
              hourlyRate: contract.hourlyRate.toFixed(2),
              commissionPercent: contract.commissionPercent.toFixed(2),
              tutorShare: tutorShare.toFixed(2),
              adminShare: adminShare.toFixed(2),
            };
          })}
        />
      )}
    </div>
  );
}
