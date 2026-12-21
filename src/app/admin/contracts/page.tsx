import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import {
  terminateContract,
  updateContractStartDate,
} from "@/actions/contracts";

export default async function AdminContractsPage({
  searchParams,
}: {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
}) {
  await requireRole("ADMIN");

  const params = await searchParams;

  const contracts = await db.contract.findMany({
    orderBy: {
      createdAt: "desc",
    },

    include: {
      request: {
        select: {
          subject: true,
          schedule: true,
          mode: true,

          child: {
            select: {
              name: true,
              grade: true,
            },
          },
        },
      },

      tutor: {
        select: {
          user: {
            select: {
              name: true,
              phone: true,
            },
          },
        },
      },

      parent: {
        select: {
          user: {
            select: {
              name: true,
              phone: true,
            },
          },
        },
      },
    },
  });

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">

      <h1 className="text-3xl font-bold">
        Contracts
      </h1>

      <p className="mb-7 mt-2 text-slate-500">
        {contracts.length} contracts
      </p>

      {params.success === "terminated" && (
        <div className="alert-success mb-6">
          Contract terminated. The parent can now rate the tutor.
        </div>
      )}

      {params.error && (
        <div className="alert-error mb-6">
          The contract could not be terminated. Please try again.
        </div>
      )}

      {contracts.length === 0 && (
        <div className="card text-center">
          No contracts have been created yet.
        </div>
      )}

      <div className="space-y-6">

        {contracts.map((contract) => {
          const adminShare = contract.hourlyRate
            .mul(contract.commissionPercent)
            .div(100)
            .toDecimalPlaces(2);

          const tutorShare = contract.hourlyRate
            .minus(adminShare);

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

                <span className={`badge ${
                  contract.status === "ACTIVE"
                    ? "bg-teal-100 text-teal-800"
                    : "bg-slate-200 text-slate-700"
                }`}>
                  {contract.status}
                </span>

              </div>

              <div className="mt-6 grid gap-5 md:grid-cols-3">

                <div>
                  <p className="text-sm text-slate-500">
                    Parent
                  </p>

                  <p className="mt-1 font-semibold">
                    {contract.parent.user.name}
                  </p>

                  <p className="mt-1 text-sm">
                    {contract.parent.user.phone}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Tutor
                  </p>

                  <p className="mt-1 font-semibold">
                    {contract.tutor.user.name}
                  </p>

                  <p className="mt-1 text-sm">
                    {contract.tutor.user.phone}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Start date
                  </p>

                  <p className="mt-1 font-semibold">
                    {contract.startDate.toISOString().slice(0, 10)}
                  </p>

                  <p className="mt-1 text-sm">
                    {contract.request.mode}
                  </p>
                </div>

              </div>

              <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 md:grid-cols-4">

                <div>
                  <p className="text-sm text-slate-500">
                    Hourly rate
                  </p>

                  <p className="mt-2 font-bold">
                    {currency} {contract.hourlyRate.toFixed(2)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Commission
                  </p>

                  <p className="mt-2 font-bold">
                    {contract.commissionPercent.toFixed(2)}%
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Tutor per hour
                  </p>

                  <p className="mt-2 font-bold text-teal-700">
                    {currency} {tutorShare.toFixed(2)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Admin per hour
                  </p>

                  <p className="mt-2 font-bold text-blue-700">
                    {currency} {adminShare.toFixed(2)}
                  </p>
                </div>

              </div>

              <p className="mt-5 whitespace-pre-wrap text-sm text-slate-600">
                {contract.request.schedule}
              </p>

              <div className="mt-6 flex flex-wrap items-end gap-3 border-t border-slate-200 pt-5">
                <form
                  action={updateContractStartDate}
                  className="flex flex-wrap items-end gap-3"
                >
                <input
                  type="hidden"
                  name="contractId"
                  value={contract.id}
                />

                <label>
                  Adjust start date

                  <input
                    name="startDate"
                    type="date"
                    defaultValue={contract.startDate.toISOString().slice(0, 10)}
                    min="1900-01-01"
                    max={contract.endDate
                      ? contract.endDate.toISOString().slice(0, 10)
                      : undefined}
                    required
                  />
                </label>

                  <button type="submit" className="btn btn-secondary">
                    Save start date
                  </button>
                </form>

                {contract.status === "ACTIVE" && (
                  <form action={terminateContract}>
                    <input
                      type="hidden"
                      name="contractId"
                      value={contract.id}
                    />

                    <button type="submit" className="btn btn-danger">
                      Terminate contract
                    </button>
                  </form>
                )}
              </div>

            </article>
          );
        })}

      </div>
    </div>
  );
}
