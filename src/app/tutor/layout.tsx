import { requireRole } from "@/lib/access";
import TutorNavigation from "@/components/TutorNavigation";

export default async function TutorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole("TUTOR");

  return (
    <>
      <div className="mx-auto max-w-6xl px-5 pt-8">
        <TutorNavigation />
      </div>

      {children}
    </>
  );
}
