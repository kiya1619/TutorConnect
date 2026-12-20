import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";

export default async function TutorContractsPage() {
  const user = await requireRole("TUTOR");

  const contracts = await db.contract.findMany({
    where: {
      tutorId: user.id,
      status: "ACTIVE",

      tutor: {
        status: "APPROVED",
      },
    },

    select: {
      id: true,
      startDate: true,
      hourlyRate: true,
      commissionPercent: true,

      request: {
        select: {
          subject: true,
          mode: true,
          schedule: true,

          child: {
            select: {
              name: true,
              grade: true,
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

      <Link
        href="/tutor"
        className="font-semibold text-teal-700"
      >
        ← Dashboard
      </Link>

      <h1 className="mb-7 mt-5 text-3xl font-bold">
        My contracts
      </h1>

      {contracts.length === 0 && (
        <section className="card text-center">
          You don't have any active contracts yet.
        </section>
      )}

      <div className="space-y-6">
        {contracts.map((contract) => {
          const fee = contract.hourlyRate
            .mul(contract.commissionPercent)
            .div(100)
            .toDecimalPlaces(2);

          const earnings = contract.hourlyRate.minus(fee);

          return (
            <article key={contract.id} className="card">

              <div className="flex flex-wrap items-center justify-between gap-3">

                <div>
                  <h2 className="text-xl font-bold">
                    {contract.request.subject}
                  </h2>

                  <p className="mt-2 text-slate-500">
                    {contract.request.child.name}
                    {" · "}
                    {contract.request.child.grade}
                  </p>
                </div>

                <span className="badge bg-emerald-100 text-emerald-800">
                  ACTIVE
                </span>
              </div>

              <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 md:grid-cols-3">

                <div>
                  <p className="text-sm text-slate-500">
                    Teaching mode
                  </p>

                  <p className="mt-2 font-semibold">
                    {contract.request.mode}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Start date
                  </p>

                  <p className="mt-2 font-semibold">
                    {contract.startDate.toISOString().slice(0, 10)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Estimated earnings per hour
                  </p>

                  <p className="mt-2 font-bold text-teal-700">
                    {currency} {earnings.toFixed(2)}
                  </p>
                </div>

              </div>

              <p className="mt-5 whitespace-pre-wrap text-slate-600">
                {contract.request.schedule}
              </p>

            </article>
          );
        })}
      </div>
    </div>
  );
}
