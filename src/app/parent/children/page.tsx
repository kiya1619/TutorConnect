import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import ParentNavigation from "@/components/ParentNavigation";
import ChildForm from "@/components/ChildForm";

export default async function ChildrenPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
}) {
  const user = await requireRole("PARENT");

  const params = await searchParams;

  const children = await db.child.findMany({
    where: {
      parentId: user.id,
    },

    orderBy: {
      name: "asc",
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">

      <h1 className="mb-6 text-3xl font-bold">
        My children
      </h1>

      <ParentNavigation />

      <div className="space-y-5">

        {children.map((child) => (
          <article key={child.id} className="card">

            <h2 className="text-xl font-bold">
              {child.name}
            </h2>

            <div className="mt-3 flex flex-wrap gap-3">
              <span className="badge bg-teal-50 text-teal-800">
                Age {child.age}
              </span>

              <span className="badge bg-blue-50 text-blue-800">
                {child.grade}
              </span>
            </div>

            <p className="mt-4 text-slate-600">
              {child.school}
            </p>

            {child.notes && (
              <p className="mt-3 whitespace-pre-wrap text-sm text-slate-500">
                {child.notes}
              </p>
            )}

            <details className="mt-5">
              <summary className="cursor-pointer font-semibold text-teal-700">
                Edit child profile
              </summary>

              <div className="mt-5">
                <ChildForm child={child} />
              </div>
            </details>

          </article>
        ))}

        <section className="card">
          <h2 className="mb-6 text-xl font-bold">
            + Add a child
          </h2>

          <ChildForm />
        </section>

      </div>
    </div>
  );
}
