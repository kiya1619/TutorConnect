import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import ParentNavigation from "@/components/ParentNavigation";

export default async function AssignedTutorsPage() {
  const user = await requireRole("PARENT");

  const contracts = await db.contract.findMany({
    where: {
      parentId: user.id,
      status: "ACTIVE",

      request: {
        parentId: user.id,
        status: "ASSIGNED",
        child: {
          parentId: user.id,
        },
      },
    },

    select: {
      id: true,
      hourlyRate: true,
      startDate: true,

      request: {
        select: {
          subject: true,
          schedule: true,
          mode: true,

          child: {
            select: {
              name: true,
            },
          },
        },
      },

      tutor: {
        select: {
          bio: true,

          user: {
            select: {
              name: true,
              email: true,
              phone: true,
            },
          },
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">

      <h1 className="mb-6 text-3xl font-bold">
        My tutors
      </h1>

      <ParentNavigation />

      {contracts.length === 0 && (
        <div className="card text-center">
          <h2 className="text-xl font-bold">
            No active tutors yet
          </h2>

          <p className="mt-3 text-slate-500">
            Assigned tutors will appear here once
            your request is approved and assigned.
          </p>
        </div>
      )}

      <div className="space-y-6">
        {contracts.map((contract) => (
          <article key={contract.id} className="card">

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">
                  {contract.tutor.user.name}
                </h2>

                <p className="mt-2 text-slate-500">
                  {contract.request.subject}
                  {" for "}
                  {contract.request.child.name}
                </p>
              </div>

              <span className="badge bg-emerald-100 text-emerald-800">
                ACTIVE
              </span>
            </div>

            <p className="mt-5 whitespace-pre-wrap leading-7 text-slate-600">
              {contract.tutor.bio}
            </p>

            <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 md:grid-cols-2">

              <div>
                <p className="text-sm text-slate-500">
                  Phone number
                </p>

                <a
                  className="mt-1 block font-semibold text-teal-700"
                  href={`tel:${contract.tutor.user.phone}`}
                >
                  {contract.tutor.user.phone}
                </a>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Email
                </p>

                <a
                  className="mt-1 block break-all font-semibold text-teal-700"
                  href={`mailto:${contract.tutor.user.email}`}
                >
                  {contract.tutor.user.email}
                </a>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Hourly rate
                </p>

                <p className="mt-1 font-semibold">
                  {currency} {contract.hourlyRate.toFixed(2)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Start date
                </p>

                <p className="mt-1 font-semibold">
                  {contract.startDate.toISOString().slice(0, 10)}
                </p>
              </div>

            </div>

            <div className="mt-5">
              <p className="font-semibold">
                Schedule · {contract.request.mode}
              </p>

              <p className="mt-2 whitespace-pre-wrap text-slate-600">
                {contract.request.schedule}
              </p>
            </div>

          </article>
        ))}
      </div>
    </div>
  );
}
