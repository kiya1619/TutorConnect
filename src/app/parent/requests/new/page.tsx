import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { createTutorRequest } from "@/actions/parent";
import ParentNavigation from "@/components/ParentNavigation";
import SubmitButton from "@/components/SubmitButton";

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireRole("PARENT");

  const params = await searchParams;

  const children = await db.child.findMany({
    where: {
      parentId: user.id,
    },

    select: {
      id: true,
      name: true,
      grade: true,
    },

    orderBy: {
      name: "asc",
    },
  });

  const currency = process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">

      <h1 className="mb-6 text-3xl font-bold">
        Request a tutor
      </h1>

      <ParentNavigation />

      {children.length === 0 ? (
        <section className="card text-center">
          <h2 className="text-xl font-bold">
            Add a child first
          </h2>

          <p className="mt-3 text-slate-500">
            You need a child profile before requesting
            a tutor.
          </p>

          <Link
            href="/parent/children"
            className="btn mt-6"
          >
            Add child
          </Link>
        </section>
      ) : (
        <form
          action={createTutorRequest}
          className="card space-y-6"
        >

          <label>
            Select child

            <select
              name="childId"
              defaultValue=""
              required
            >
              <option value="" disabled>
                Choose a child
              </option>

              {children.map((child) => (
                <option
                  key={child.id}
                  value={child.id}
                >
                  {child.name} — {child.grade}
                </option>
              ))}
            </select>
          </label>

          <label>
            Subject

            <input
              name="subject"
              placeholder="Mathematics"
              maxLength={80}
              required
            />
          </label>

          <label>
            Teaching mode

            <select
              name="mode"
              defaultValue="HOME"
              required
            >
              <option value="HOME">
                Home tutoring
              </option>

              <option value="ONLINE">
                Online tutoring
              </option>
            </select>
          </label>

          <label>
            Preferred schedule

            <textarea
              name="schedule"
              rows={4}
              maxLength={1000}
              placeholder="Monday, Wednesday and Friday from 5 PM to 7 PM"
              required
            />
          </label>

          <label>
            Preferred hourly budget ({currency})

            <input
              type="number"
              name="budget"
              min="0.01"
              max="999999999.99"
              step="0.01"
              placeholder="500.00"
              required
            />
          </label>

          <div className="rounded-xl bg-teal-50 p-4 text-sm leading-6 text-teal-800">
            Our administrator will review your request
            and assign an approved tutor. Tutor contact
            information becomes available after assignment.
          </div>

          <SubmitButton label="Submit tutor request" />

        </form>
      )}
    </div>
  );
}
