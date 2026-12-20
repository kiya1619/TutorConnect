import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";

export default async function AdminParentsPage() {
  await requireRole("ADMIN");

  const parents = await db.parent.findMany({
    select: {
      userId: true,
      address: true,
      city: true,
      latitude: true,
      longitude: true,

      user: {
        select: {
          name: true,
          phone: true,
          email: true,
          createdAt: true,
        },
      },

      children: {
        select: {
          id: true,
          name: true,
          age: true,
          grade: true,
          school: true,
          notes: true,
        },
      },

      _count: {
        select: {
          requests: true,
          contracts: true,
        },
      },
    },

    orderBy: {
      user: {
        createdAt: "desc",
      },
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">

      <div className="mb-7">
        <h1 className="text-3xl font-bold">
          Registered parents
        </h1>

        <p className="mt-2 text-slate-500">
          {parents.length} registered parent accounts
        </p>
      </div>

      {parents.length === 0 && (
        <div className="card text-center">
          No parents have registered yet.
        </div>
      )}

      <div className="space-y-6">
        {parents.map((parent) => (
          <article
            key={parent.userId}
            className="card"
          >
            <h2 className="text-xl font-bold">
              {parent.user.name}
            </h2>

            <div className="mt-5 grid gap-5 md:grid-cols-2">

              <div>
                <p className="text-sm text-slate-500">
                  Email
                </p>

                <p className="break-all font-medium">
                  {parent.user.email}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Phone
                </p>

                <p className="font-medium">
                  {parent.user.phone}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Location
                </p>

                <p className="font-medium">
                  {parent.city} — {parent.address}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  GPS coordinates
                </p>

                <p className="font-medium">
                  {parent.latitude !== null &&
                   parent.longitude !== null
                    ? `${parent.latitude.toString()}, ${parent.longitude.toString()}`
                    : "Not provided"}
                </p>
              </div>

            </div>

            <div className="mt-5 flex flex-wrap gap-3">

              <span className="badge bg-teal-50 text-teal-800">
                {parent.children.length} children
              </span>

              <span className="badge bg-blue-50 text-blue-800">
                {parent._count.requests} requests
              </span>

              <span className="badge bg-purple-50 text-purple-800">
                {parent._count.contracts} contracts
              </span>

            </div>

            <details className="mt-5">
              <summary className="cursor-pointer font-semibold text-teal-700">
                View children
              </summary>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {parent.children.map((child) => (
                  <div
                    key={child.id}
                    className="rounded-xl bg-slate-50 p-5"
                  >
                    <p className="font-semibold">
                      {child.name}
                    </p>

                    <p className="mt-2 text-sm">
                      Age {child.age} · {child.grade}
                    </p>

                    <p className="mt-2 text-sm text-slate-500">
                      {child.school}
                    </p>

                    {child.notes && (
                      <p className="mt-3 whitespace-pre-wrap text-sm text-slate-500">
                        {child.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </details>

          </article>
        ))}
      </div>
    </div>
  );
}
