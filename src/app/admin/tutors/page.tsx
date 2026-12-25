import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import AdminTutorsTable from "@/components/AdminTutorsTable";
import Link from "next/link";

export default async function AdminTutorsPage() {
  await requireRole("ADMIN");

  const tutors = await db.tutor.findMany({
    orderBy: [
      { status: "asc" },
      { createdAt: "desc" },
    ],
    include: {
      user: {
        select: {
          name: true,
          email: true,
          phone: true,
          status: true,
        },
      },
      education: {
        orderBy: { year: "desc" },
      },
      documents: {
        select: {
          id: true,
          type: true,
          fileSize: true,
        },
      },
      _count: {
        select: {
          contracts: true,
        },
      },
    },
  });

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">Administration</p>
          <h1 className="mt-2 text-3xl font-bold">All tutors</h1>
          <p className="mt-2 text-slate-500">{tutors.length} registered tutors</p>
        </div>
        <Link href="/admin/register/tutors" className="btn">+ Add tutor</Link>
      </div>

      <AdminTutorsTable
        currency={currency}
        tutors={tutors.map((tutor) => ({
          id: tutor.userId,
          name: tutor.user.name,
          email: tutor.user.email,
          phone: tutor.user.phone,
          status: tutor.status,
          accountStatus: tutor.user.status,
          profilePicture: tutor.profilePicture,
          area: tutor.area,
          subjects: tutor.subjects,
          hourlyRate: tutor.hourlyRate.toFixed(2),
          ratingAverage: tutor.ratingAverage.toFixed(1),
          contractCount: tutor._count.contracts,
          bio: tutor.bio,
          createdAt: tutor.createdAt.toISOString().slice(0, 10),
          rejectReason: tutor.rejectReason,
          education: tutor.education,
          documents: tutor.documents,
        }))}
      />
    </div>
  );
}
