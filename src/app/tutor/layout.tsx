import { requireRole } from "@/lib/access";

export default async function TutorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole("TUTOR");

  return children;
}
