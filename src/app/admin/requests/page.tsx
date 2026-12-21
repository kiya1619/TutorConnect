import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import AssignmentForm from "@/components/AssignmentForm";

function currentDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIMEZONE || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value;

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");

  const params = await searchParams;

  const [requests, tutors, settings] =
    await Promise.all([

      db.tutorRequest.findMany({
        where: {
          parent: {
            user: {
              status: "ACTIVE",
            },
          },
        },

        include: {
          child: {
            select: {
              name: true,
              age: true,
              grade: true,
              parentId: true,
            },
          },

          parent: {
            select: {
              city: true,
              address: true,

              user: {
                select: {
                  name: true,
                  phone: true,
                  email: true,
                },
              },
            },
          },
        },

        orderBy: {
          createdAt: "asc",
        },
      }),

      db.tutor.findMany({
        where: {
          status: "APPROVED",

          user: {
            role: "TUTOR",
            status: "ACTIVE",
          },
        },

        select: {
          userId: true,
          area: true,
          subjects: true,
          hourlyRate: true,

          user: {
            select: {
              name: true,
            },
          },
        },

        orderBy: {
          user: {
            name: "asc",
          },
        },
      }),

      db.settings.findUnique({
        where: { id: 1 },
      }),

    ]);

  const commission =
    settings?.defaultCommissionPercent.toFixed(2)
    || "30.00";

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  const today = currentDate();

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">

      <div className="mb-7">
        <h1 className="text-3xl font-bold">
          Tutor requests
        </h1>

        <p className="mt-2 text-slate-500">
          {requests.length} total requests
        </p>
      </div>

      {requests.length === 0 && (
        <div className="card text-center">
          No tutor requests.
        </div>
      )}

      <div className="space-y-7">

        {requests.map((request) => {
          const matches = tutors;

          return (
            <article key={request.id} className="card">

              <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto]">

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-bold">
                        {request.subject}
                      </h2>

                      <p className="mt-1 text-slate-500">
                        {request.child.name} · {request.child.grade}
                      </p>
                    </div>

                    <span className={`badge ${
                      request.status === "OPEN"
                        ? "bg-amber-100 text-amber-800"
                        : request.status === "ASSIGNED"
                          ? "bg-teal-100 text-teal-800"
                          : "bg-slate-100 text-slate-700"
                    }`}>
                      {request.status}
                    </span>
                  </div>

                  <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 md:grid-cols-3">

                <div>
                  <p className="text-sm text-slate-500">
                    Parent
                  </p>

                  <p className="mt-1 font-semibold">
                    {request.parent.user.name}
                  </p>

                  <p className="mt-1 text-sm">
                    {request.parent.user.phone}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Location
                  </p>

                  <p className="mt-1 font-semibold">
                    {request.parent.city}
                  </p>

                  <p className="mt-1 text-sm">
                    {request.parent.address}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Preferred hourly budget
                  </p>

                  <p className="mt-1 font-semibold">
                    {currency} {request.budget.toFixed(2)}
                  </p>

                  <p className="mt-1 text-sm">
                    {request.mode}
                  </p>
                </div>

                  </div>

                  <div className="mt-5">

                <h3 className="font-semibold">
                  Preferred schedule
                </h3>

                <p className="mt-2 whitespace-pre-wrap text-slate-600">
                  {request.schedule}
                </p>

                  </div>
                </div>

                <div className="md:border-l md:border-slate-200 md:pl-6">

                  <h3 className="text-lg font-bold">
                    Tutor assignment
                  </h3>

                  {request.status !== "OPEN" ? (
                    <p className="mt-2 text-sm text-slate-500">
                      This request is {request.status.toLowerCase()}.
                    </p>
                  ) : matches.length === 0 ? (
                    <div className="mt-3 rounded-xl bg-amber-50 p-4 text-amber-800">
                      No approved tutors are available.
                    </div>
                  ) : (
                    <div className="mt-4">
                      <AssignmentForm
                        requestId={request.id}
                        tutors={matches.map((tutor) => ({
                          id: tutor.userId,
                          name: tutor.user.name,
                          area: tutor.area,
                          subjects: tutor.subjects,
                          hourlyRate:
                            tutor.hourlyRate.toFixed(2),
                        }))}
                        commission={commission}
                        currency={currency}
                        today={today}
                      />
                    </div>
                  )}

                </div>
              </div>
            </article>
          );
        })}

      </div>
    </div>
  );
}
