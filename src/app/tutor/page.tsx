import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import StatusBadge from "@/components/StatusBadge";
import TutorStatusToast from "@/components/TutorStatusToast";
import TutorProfilePictureUpload from "@/components/TutorProfilePictureUpload";

export default async function TutorDashboard({
  searchParams,
}: {
  searchParams: Promise<{
    success?: string;
    error?: string;
  }>;
}) {
  const user = await requireRole("TUTOR");
  const params = await searchParams;

  const tutor = await db.tutor.findUnique({
    where: {
      userId: user.id,
    },

    include: {
      education: true,
    },
  });

  if (!tutor) {
    notFound();
  }

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-teal-700">
            Tutor Dashboard
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Welcome, {user.name}
          </h1>
        </div>

        <StatusBadge status={tutor.status} />
      </div>

      <TutorStatusToast
        status={tutor.status}
        reason={tutor.rejectReason}
        statusKey={`${tutor.userId}:${tutor.status}:${tutor.updatedAt.toISOString()}`}
      />

      {params.success === "picture" && (
        <div className="alert-success mb-6">
          Profile picture uploaded successfully.
        </div>
      )}

      {params.error === "picture" && (
        <div className="alert-error mb-6">
          Upload a valid JPG or PNG profile picture.
        </div>
      )}

      <section className="card mb-6">
        <h2 className="text-xl font-bold">Profile picture</h2>

        <p className="mt-2 text-sm text-slate-500">
          Upload a clear JPG or PNG image. It will appear on the public tutor list.
        </p>

        <TutorProfilePictureUpload
          currentPicture={tutor.profilePicture}
          name={user.name}
        />
      </section>

      <section className="mb-6 grid gap-5 md:grid-cols-3">

        <div className="card">
          <p className="text-sm text-slate-500">
            Hourly rate
          </p>

          <p className="mt-3 text-2xl font-bold">
            {currency} {tutor.hourlyRate.toFixed(2)}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Subjects
          </p>

          <p className="mt-3 text-2xl font-bold">
            {tutor.subjects.length}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Service area
          </p>

          <p className="mt-3 break-words text-xl font-bold">
            {tutor.area}
          </p>
        </div>

      </section>

      <div className="grid gap-6 md:grid-cols-2">

        <section className="card">
          <h2 className="mb-5 text-xl font-bold">
            My profile
          </h2>

          <div className="space-y-4 text-sm">

            <div>
              <p className="text-slate-500">Email</p>
              <p className="mt-1 break-all font-medium">
                {user.email}
              </p>
            </div>

            <div>
              <p className="text-slate-500">Phone</p>
              <p className="mt-1 font-medium">
                {user.phone}
              </p>
            </div>

            <div>
              <p className="text-slate-500">Biography</p>
              <p className="mt-2 whitespace-pre-wrap leading-7">
                {tutor.bio}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {tutor.subjects.map((subject) => (
                <span
                  key={subject}
                  className="badge bg-teal-50 text-teal-800"
                >
                  {subject}
                </span>
              ))}
            </div>

          </div>
        </section>

        <section className="card">
          <h2 className="mb-5 text-xl font-bold">
            Education
          </h2>

          <div className="space-y-4">
            {tutor.education.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-slate-50 p-4"
              >
                <p className="font-semibold">
                  {item.degree}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  {item.institution} · {item.year}
                </p>
              </div>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
}
