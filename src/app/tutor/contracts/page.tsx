import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import TutorContractsList from "@/components/TutorContractsList";

export default async function TutorContractsPage() {
  const user = await requireRole("TUTOR");

  const contracts = await db.contract.findMany({
    where: {
      tutorId: user.id,
      status: {
        in: ["ACTIVE", "CANCELLED"],
      },

      tutor: {
        status: "APPROVED",
      },
    },

    select: {
      id: true,
      startDate: true,
      endDate: true,
      status: true,
      hourlyRate: true,
      commissionPercent: true,

      sessions: {
        select: {
          id: true,
          date: true,
          hours: true,
          lessonTaught: true,
          status: true,
          tutorAmount: true,
        },
        orderBy: {
          date: "asc",
        },
      },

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

      <TutorContractsList
        currency={currency}
        contracts={contracts.map((contract) => {
          const fee = contract.hourlyRate
            .mul(contract.commissionPercent)
            .div(100)
            .toDecimalPlaces(2);

          const earnings = contract.hourlyRate.minus(fee);

          return {
            id: contract.id,
            subject: contract.request.subject,
            childName: contract.request.child.name,
            childGrade: contract.request.child.grade,
            mode: contract.request.mode,
            schedule: contract.request.schedule,
            status:
              contract.status === "CANCELLED"
                ? "CANCELLED"
                : "ACTIVE",
            startDate:
              contract.startDate.toISOString().slice(0, 10),
            endDate:
              contract.endDate
                ? contract.endDate.toISOString().slice(0, 10)
                : null,
            earningsPerHour: earnings.toFixed(2),
            sessions: contract.sessions.map((session) => ({
              id: session.id,
              date: session.date.toISOString().slice(0, 10),
              hours: session.hours.toFixed(2),
              lesson: session.lessonTaught,
              status: session.status,
              earnings:
                session.status === "APPROVED" &&
                session.tutorAmount
                  ? session.tutorAmount.toFixed(2)
                  : null,
            })),
          };
        })}
      />
    </div>
  );
}
