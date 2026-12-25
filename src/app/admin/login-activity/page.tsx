import Link from "next/link";
import { db } from "@/lib/db";

const PAGE_SIZE = 50;

function displayDate(date: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: process.env.APP_TIMEZONE || "UTC",
  }).format(date);
}

export default async function AdminLoginActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const parsedPage = Number(params.page ?? "1");
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const [total, events] = await Promise.all([
    db.loginEvent.count(),
    db.loginEvent.findMany({
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        user: { select: { name: true, email: true, role: true } },
      },
    }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-5 py-8">
      <section className="rounded-3xl bg-slate-950 px-7 py-8 text-white sm:px-10">
        <p className="text-sm font-bold uppercase tracking-[.18em] text-teal-300">System administration</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Login IP history</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
          Successful sign-ins with the account, source IP address, and browser details. Showing the newest 50 entries per page.
        </p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-950">Sign-in activity</h2>
            <p className="mt-1 text-sm text-slate-500">{new Intl.NumberFormat("en-US").format(total)} successful sign-ins recorded</p>
          </div>
          <Link href="/admin/database" className="text-sm font-semibold text-teal-800 hover:text-teal-950">Database monitoring</Link>
        </div>
        {events.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No successful sign-ins have been recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-5 py-3">Signed in</th><th className="px-5 py-3">Account</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">IP address</th><th className="px-5 py-3">Browser / device</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => (
                  <tr key={event.id}>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">{displayDate(event.createdAt)}</td>
                    <td className="px-5 py-3"><p className="font-semibold text-slate-900">{event.user.name}</p><p className="text-xs text-slate-500">{event.user.email}</p></td>
                    <td className="px-5 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{event.user.role}</span></td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-700">{event.ipAddress}</td>
                    <td className="max-w-sm px-5 py-3 text-xs text-slate-600"><span className="line-clamp-2">{event.userAgent || "Not provided"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-4 text-sm">
          {page > 1 ? <Link href={`/admin/login-activity?page=${page - 1}`} className="font-semibold text-teal-800 hover:text-teal-950">← Newer</Link> : <span />}
          <span className="text-slate-500">Page {page} of {pageCount}</span>
          {page < pageCount ? <Link href={`/admin/login-activity?page=${page + 1}`} className="font-semibold text-teal-800 hover:text-teal-950">Older →</Link> : <span />}
        </div>
      </section>
    </div>
  );
}
