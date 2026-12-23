import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import AdminRequestsTable from "@/components/AdminRequestsTable";

function currentDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIMEZONE || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const requestTimezone = process.env.APP_TIMEZONE || "UTC";
  const requestDateFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: requestTimezone,
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const requestTimeFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: requestTimezone,
    hour: "numeric",
    minute: "2-digit",
  });

  const [requests, tutors, settings] = await Promise.all([
    db.tutorRequest.findMany({
      where: { parent: { user: { status: "ACTIVE" } } },
      include: {
        child: { select: { name: true, age: true, grade: true } },
        contract: { select: { status: true, tutor: { select: { user: { select: { name: true } } } } } },
        parent: {
          select: {
            city: true,
            address: true,
            user: { select: { name: true, phone: true, email: true } },
          },
        },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    db.tutor.findMany({
      where: { status: "APPROVED", user: { role: "TUTOR", status: "ACTIVE" } },
      select: {
        userId: true,
        area: true,
        subjects: true,
        hourlyRate: true,
        user: { select: { name: true } },
      },
      orderBy: { user: { name: "asc" } },
    }),
    db.settings.findUnique({ where: { id: 1 } }),
  ]);

  const commission = settings?.defaultCommissionPercent.toFixed(2) || "30.00";
  const currency = process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:py-10">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-7 text-white shadow-xl sm:p-10">
        <div aria-hidden="true" className="absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-teal-300">Administration · Matching</p><h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Tutor request queue</h1><p className="mt-3 max-w-2xl leading-7 text-slate-300">Search family requests, review the details, and assign an approved tutor. Requests are ordered by submission date, oldest first.</p></div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 backdrop-blur-sm"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">All requests</p><p className="mt-1 text-3xl font-bold">{requests.length}</p></div>
        </div>
      </section>

      {params.error && <div className="alert-error mt-6">The request could not be processed. Please review the details and try again.</div>}

      <AdminRequestsTable
        requests={requests.map((request) => ({
          id: request.id,
          subject: request.subject,
          status: request.contract ? (request.contract.status === "ACTIVE" ? "ASSIGNED" : "CLOSED") : request.status,
          assignedTutorName: request.contract?.tutor.user.name ?? null,
          mode: request.mode,
          childName: request.child.name,
          childAge: request.child.age,
          childGrade: request.child.grade,
          parentName: request.parent.user.name,
          parentPhone: request.parent.user.phone,
          parentEmail: request.parent.user.email,
          city: request.parent.city,
          address: request.parent.address,
          schedule: request.schedule,
          budget: request.budget.toFixed(2),
          requestedDate: requestDateFormatter.format(request.createdAt),
          requestedTime: requestTimeFormatter.format(request.createdAt),
        }))}
        tutors={tutors.map((tutor) => ({
          id: tutor.userId,
          name: tutor.user.name,
          area: tutor.area,
          subjects: tutor.subjects,
          hourlyRate: tutor.hourlyRate.toFixed(2),
        }))}
        commission={commission}
        currency={currency}
        today={currentDate()}
      />
    </div>
  );
}
