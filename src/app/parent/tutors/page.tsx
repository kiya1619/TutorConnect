import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import ParentTutorsTable from "@/components/ParentTutorsTable";

export default async function AssignedTutorsPage({
  searchParams,
}: {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
}) {
  const user = await requireRole("PARENT");
  const params = await searchParams;

  const contracts = await db.contract.findMany({
    where: {
      parentId: user.id,
      status: {
        in: ["ACTIVE", "CANCELLED"],
      },

      request: {
        parentId: user.id,
        status: {
          in: ["ASSIGNED", "CLOSED"],
        },
        child: {
          parentId: user.id,
        },
      },
    },

    select: {
      id: true,
      hourlyRate: true,
      startDate: true,
      endDate: true,
      status: true,

      rating: {
        select: {
          stars: true,
          comment: true,
        },
      },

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
          area: true,
          subjects: true,
          profilePicture: true,

          education: {
            select: {
              degree: true,
              institution: true,
              year: true,
            },
            orderBy: { year: "desc" },
          },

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

      {params.success === "rating" && (
        <div className="alert-success mb-6">
          Tutor rating submitted successfully.
        </div>
      )}

      {params.error && (
        <div className="alert-error mb-6">
          The rating could not be submitted. Please try again.
        </div>
      )}

      {contracts.length === 0 ? (
        <div className="card text-center">
          <h2 className="text-xl font-bold">
            No tutors yet
          </h2>

          <p className="mt-3 text-slate-500">
            Assigned tutors will appear here once
            your request is approved and assigned.
          </p>
        </div>
      ) : (
        <ParentTutorsTable
          currency={currency}
          tutors={contracts.map((contract) => ({
            id: contract.id,
            tutorName: contract.tutor.user.name,
            subject: contract.request.subject,
            childName: contract.request.child.name,
            status:
              contract.status === "CANCELLED"
                ? "CANCELLED"
                : "ACTIVE",
            mode: contract.request.mode,
            hourlyRate: contract.hourlyRate.toFixed(2),
            startDate:
              contract.startDate.toISOString().slice(0, 10),
            endDate:
              contract.endDate
                ? contract.endDate.toISOString().slice(0, 10)
                : null,
            schedule: contract.request.schedule,
            bio: contract.tutor.bio,
            area: contract.tutor.area,
            subjects: contract.tutor.subjects,
            profilePicture: contract.tutor.profilePicture,
            education: contract.tutor.education,
            email: contract.tutor.user.email,
            phone: contract.tutor.user.phone,
            rating: contract.rating,
          }))}
        />
      )}
    </div>
  );
}
