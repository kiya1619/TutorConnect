import Link from "next/link";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";
import SessionForm from "@/components/SessionForm";

import {
  formatSessionDate,
  platformToday,
  sessionDate,
} from "@/lib/session-dates";

export default async function LogSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireRole("TUTOR");

  const params = await searchParams;

  const today = platformToday();

  const contracts = await db.contract.findMany({
    where: {
      tutorId: user.id,
      status: "ACTIVE",

      OR: [
        { endDate: null },
        { endDate: { gte: sessionDate(today) } },
      ],

      tutor: {
        status: "APPROVED",
      },

      request: {
        status: "ASSIGNED",
      },
    },

    select: {
      id: true,
      startDate: true,
      endDate: true,

      request: {
        select: {
          subject: true,
          schedule: true,

          child: {
            select: {
              name: true,
            },
          },
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  const errors: Record<string, string> = {
    invalid:
      "Check the date, hours and lesson information.",
    contract:
      "This contract is not available.",
    date:
      "The teaching date must be within the contract period.",
    duplicate:
      "This form was already submitted. Check your logs.",
    conflict:
      "Another submission was processed. Check your logs before retrying.",
    hours:
      "Total hours for one date cannot exceed 24.",
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">

      <div className="mb-7">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
          Daily teaching record
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Log a session
        </h1>

        <p className="mt-3 text-slate-500">
          Record the lesson you taught and the actual
          time spent with your student.
        </p>
      </div>

      {contracts.length === 0 ? (
        <div className="card text-center">

          <h2 className="text-xl font-bold">
            No active contracts
          </h2>

          <p className="mt-3 text-slate-500">
            You need an approved tutor account and an
            active contract that has not expired.
          </p>

          <Link
            href="/tutor/contracts"
            className="btn mt-5"
          >
            View contracts
          </Link>

        </div>
      ) : (
        <SessionForm
          today={today}
          submissionId={randomUUID()}

          contracts={contracts.map((contract) => ({
            id: contract.id,

            student:
              contract.request.child.name,

            subject:
              contract.request.subject,

            schedule:
              contract.request.schedule,

            startDate:
              formatSessionDate(contract.startDate),

            endDate: contract.endDate
              ? formatSessionDate(contract.endDate)
              : null,
          }))}
        />
      )}

    </div>
  );
}
