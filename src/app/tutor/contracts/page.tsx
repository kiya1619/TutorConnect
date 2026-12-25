import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import TutorContractsList from "@/components/TutorContractsList";

export default async function TutorContractsPage() {
  const user = await requireRole("TUTOR");
  const contracts = await db.contract.findMany({
    where: { tutorId: user.id, status: { in: ["ACTIVE", "COMPLETED", "CANCELLED"] }, tutor: { status: "APPROVED" } },
    select: {
      id: true,
      startDate: true,
      endDate: true,
      status: true,
      hourlyRate: true,
      commissionPercent: true,
      sessions: { select: { id: true, date: true, hours: true, lessonTaught: true, status: true, tutorAmount: true }, orderBy: { date: "asc" } },
      request: { select: { subject: true, mode: true, schedule: true, child: { select: { name: true, grade: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  const currency = process.env.DEFAULT_CURRENCY || "USD";
  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
      <section className="relative mb-6 overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 px-6 py-8 text-white shadow-xl sm:px-9 sm:py-10">
        <div aria-hidden="true" className="absolute -right-12 -top-24 h-64 w-64 rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute -bottom-32 right-1/4 h-56 w-56 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="relative"><p className="text-xs font-bold uppercase tracking-[.2em] text-teal-200">Tutoring work</p><h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">My contracts</h1><p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">Review active tutoring commitments and look back at completed or terminated contracts.</p></div>
      </section>
      <TutorContractsList currency={currency} contracts={contracts.map((contract) => {
        const fee = contract.hourlyRate.mul(contract.commissionPercent).div(100).toDecimalPlaces(2);
        const earnings = contract.hourlyRate.minus(fee);
        return {
          id: contract.id,
          subject: contract.request.subject,
          childName: contract.request.child.name,
          childGrade: contract.request.child.grade,
          mode: contract.request.mode,
          schedule: contract.request.schedule,
          status: contract.status,
          startDate: contract.startDate.toISOString().slice(0, 10),
          endDate: contract.endDate?.toISOString().slice(0, 10) ?? null,
          parentRatePerHour: contract.hourlyRate.toFixed(2),
          commissionPercent: contract.commissionPercent.toFixed(2),
          earningsPerHour: earnings.toFixed(2),
          sessions: contract.sessions.map((session) => ({
            id: session.id,
            date: session.date.toISOString().slice(0, 10),
            hours: session.hours.toFixed(2),
            lesson: session.lessonTaught,
            status: session.status,
            earnings: session.status === "APPROVED" && session.tutorAmount ? session.tutorAmount.toFixed(2) : null,
          })),
        };
      })} />
    </div>
  );
}
