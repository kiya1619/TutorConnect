import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import AdminParentsTable from "@/components/AdminParentsTable";
import Link from "next/link";

export default async function AdminParentsPage() {
  await requireRole("ADMIN");

  const parents = await db.parent.findMany({
    select: {
      userId: true,
      address: true,
      city: true,
      latitude: true,
      longitude: true,
      user: { select: { name: true, phone: true, email: true, status: true, createdAt: true } },
      children: { select: { id: true, name: true, age: true, grade: true, school: true, notes: true } },
      _count: { select: { requests: true, contracts: true } },
    },
    orderBy: { user: { createdAt: "desc" } },
  });

  const activeCount = parents.filter((parent) => parent.user.status === "ACTIVE").length;

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:py-10">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-7 text-white shadow-xl sm:p-10">
        <div aria-hidden="true" className="absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-teal-300">Administration · Families</p><h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Parent accounts</h1><p className="mt-3 max-w-2xl leading-7 text-slate-300">Browse family profiles, review children and contact details, and see their tutoring activity.</p></div>
          <Link href="/admin/register/parents" className="btn border border-white/20 bg-white text-slate-900 hover:bg-teal-50">+ Add parent</Link>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 backdrop-blur-sm"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Registered parents</p><p className="mt-1 text-3xl font-bold">{parents.length}</p><p className="mt-1 text-xs text-teal-200">{activeCount} active</p></div>
        </div>
      </section>

      {parents.length === 0 ? (
        <div className="mt-7 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-slate-600">No parents have registered yet.</div>
      ) : (
        <AdminParentsTable parents={parents.map((parent) => ({
          id: parent.userId,
          name: parent.user.name,
          phone: parent.user.phone,
          email: parent.user.email,
          accountStatus: parent.user.status,
          createdAt: parent.user.createdAt.toISOString().slice(0, 10),
          city: parent.city,
          address: parent.address,
          latitude: parent.latitude?.toString() ?? null,
          longitude: parent.longitude?.toString() ?? null,
          children: parent.children,
          requestCount: parent._count.requests,
          contractCount: parent._count.contracts,
        }))} />
      )}
    </div>
  );
}
