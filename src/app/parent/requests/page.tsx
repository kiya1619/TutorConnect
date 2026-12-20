import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import ParentNavigation from "@/components/ParentNavigation";

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string }>;
}) {
  const user = await requireRole("PARENT");

  const params = await searchParams;

  const requests = await db.tutorRequest.findMany({
    where: {
      parentId: user.id,
      child: {
        parentId: user.id,
      },
    },

    include: {
      child: {
        select: {
          name: true,
          grade: true,
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  const statusColors = {
    OPEN: "bg-amber-100 text-amber-800",
    ASSIGNED: "bg-emerald-100 text-emerald-800",
    CLOSED: "bg-slate-200 text-slate-700",
  };

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">

      <h1 className="mb-6 text-3xl font-bold">
        My tutor requests
      </h1>

      <ParentNavigation />

      {requests.length === 0 && (
        <div className="card text-center">
          <p className="text-slate-500">
            You haven't submitted any tutor requests.
          </p>

          <Link
            href="/parent/requests/new"
            className="btn mt-5"
          >
            Request a tutor
          </Link>
        </div>
      )}

      <div className="space-y-5">
        {requests.map((request) => (
          <article key={request.id} className="card">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>
                <h2 className="text-xl font-bold">
                  {request.subject}
                </h2>

                <p className="mt-2 text-slate-500">
                  {request.child.name}
                  {" · "}
                  {request.child.grade}
                </p>
              </div>

              <span
                className={`badge ${statusColors[request.status]}`}
              >
                {request.status}
              </span>

            </div>

            <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-5 md:grid-cols-3">

              <div>
                <p className="text-sm text-slate-500">
                  Mode
                </p>

                <p className="mt-1 font-semibold">
                  {request.mode}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Hourly budget
                </p>

                <p className="mt-1 font-semibold">
                  {currency} {request.budget.toFixed(2)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Submitted
                </p>

                <p className="mt-1 font-semibold">
                  {request.createdAt.toISOString().slice(0, 10)}
                </p>
              </div>

            </div>

            <p className="mt-5 whitespace-pre-wrap text-slate-600">
              {request.schedule}
            </p>

            {request.status === "ASSIGNED" && (
              <Link
                href="/parent/tutors"
                className="btn mt-5"
              >
                View assigned tutor
              </Link>
            )}

          </article>
        ))}
      </div>
    </div>
  );
}
