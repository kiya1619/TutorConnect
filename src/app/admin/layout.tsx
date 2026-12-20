import { requireRole } from "@/lib/access";
import AdminNavigation from "@/components/AdminNavigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole("ADMIN");

  return (
    <>
      <div className="mx-auto max-w-7xl px-5 pt-8">
        <AdminNavigation />
      </div>

      {children}
    </>
  );
}
