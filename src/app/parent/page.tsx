import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import ParentNavigation from "@/components/ParentNavigation";

export default async function ParentDashboard() {
  const user = await requireRole("PARENT");

  const [
    children,
    openRequests,
    activeContracts,
    requests,
  ] = await Promise.all([

    db.child.findMany({
      where: {
        parentId: user.id,
      },
      orderBy: {
        name: "asc",
      },
    }),

    db.tutorRequest.count({
      where: {
        parentId: user.id,
        status: "OPEN",
      },
    }),

    db.contract.count({
      where: {
        parentId: user.id,
        status: "ACTIVE",
      },
    }),

    db.tutorRequest.findMany({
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
          },
        },
      },

      orderBy: {
        createdAt: "desc",
      },

      take: 5,
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">

      <div className="hero mb-7 rounded-3xl p-8 text-white">
        <p className="text-sm font-medium text-teal-100">
          Parent Dashboard
        </p>

        <h1 className="mt-3 text-3xl font-bold">
          Welcome, {user.name}
        </h1>

        <p className="mt-3 text-teal-50">
          Manage your children's tutoring from one place.
        </p>
      </div>

      <ParentNavigation />

      <div className="mb-7 grid gap-5 md:grid-cols-3">

        <div className="card">
          <p className="text-sm text-slate-500">
            My children
          </p>

          <p className="mt-3 text-4xl font-bold">
            {children.length}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Open requests
          </p>

          <p className="mt-3 text-4xl font-bold text-amber-600">
            {openRequests}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Active contracts
          </p>

          <p className="mt-3 text-4xl font-bold text-teal-700">
            {activeContracts}
          </p>
        </div>

      </div>

      <div className="grid gap-6 lg:grid-cols-2">

        <section className="card">

          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              My children
            </h2>

            <Link
              href="/parent/children"
              className="font-semibold text-teal-700"
            >
              Manage
            </Link>
          </div>

          {children.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center">
              <p className="mb-5 text-slate-500">
                Add your first child to request a tutor.
              </p>

              <Link
                href="/parent/children"
                className="btn"
              >
                + Add child
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {children.map((child) => (
                <div
                  key={child.id}
                  className="rounded-xl bg-slate-50 p-4"
                >
                  <h3 className="font-semibold">
                    {child.name}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Age {child.age} · {child.grade}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {child.school}
                  </p>
                </div>
              ))}
            </div>
          )}

        </section>

        <section className="card">
          <h2 className="mb-6 text-xl font-bold">
            Recent requests
          </h2>

          {requests.length === 0 ? (
            <p className="text-slate-500">
              No tutor requests yet.
            </p>
          ) : (
            <div className="space-y-3">
              {requests.map((request) => (
                <div
                  key={request.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"
                >
                  <div>
                    <p className="font-semibold">
                      {request.subject}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {request.child.name}
                    </p>
                  </div>

                  <span className="badge bg-teal-100 text-teal-800">
                    {request.status}
                  </span>

                </div>
              ))}
            </div>
          )}

          <Link
            href="/parent/requests"
            className="mt-5 inline-block font-semibold text-teal-700"
          >
            View all requests →
          </Link>
        </section>

      </div>
    </div>
  );
}
