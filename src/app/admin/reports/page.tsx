import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { sendTelegramReports, updateParentTelegram, updateReportSettings, updateTutorTelegram } from "@/actions/reports";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string; modal?: string; parentId?: string; tutorId?: string }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const [settings, parents, tutors] = await Promise.all([
    db.settings.findUnique({ where: { id: 1 } }),
    db.parent.findMany({
      include: { user: { select: { name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
    db.tutor.findMany({
      where: {
        status: "APPROVED",
        user: { role: "TUTOR", status: "ACTIVE" },
      },
      include: { user: { select: { name: true } } },
      orderBy: { user: { name: "asc" } },
    }),
  ]);

  const selectedParent = parents.find((parent) => parent.userId === params.parentId) || null;
  const selectedTutor = tutors.find((tutor) => tutor.userId === params.tutorId) || null;

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <Link href="/admin" className="font-semibold text-teal-700">← Admin dashboard</Link>
      <h1 className="mt-5 text-3xl font-bold">Telegram & Scheduled Reports</h1>

      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/admin/reports?modal=settings" className="btn">Report settings</Link>
        <Link href="/admin/reports?modal=chats" className="btn btn-secondary">Manage Telegram chats</Link>
        <form action={sendTelegramReports}><button className="btn btn-secondary" type="submit">Send reports now</button></form>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <div className="card"><p className="text-sm text-slate-500">Channel</p><p className="mt-2 text-xl font-bold">{settings?.defaultReportChannel || "NONE"}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Frequency</p><p className="mt-2 text-xl font-bold">{settings?.defaultReportFrequency || "MONTHLY"}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Configured parents</p><p className="mt-2 text-xl font-bold">{parents.filter((parent) => parent.telegramChatId).length}</p></div>
      </div>

      <section className="card mt-7 p-0">
        <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold">Parent Telegram delivery</h2></div>
        {parents.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No parents found.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {parents.map((parent) => (
              <div key={parent.userId} className="flex items-center justify-between gap-4 px-5 py-4">
                <p className="truncate font-semibold">{parent.user.name}</p>
                <Link href={`/admin/reports?modal=chat&parentId=${parent.userId}`} className="shrink-0 text-sm font-semibold text-teal-700 hover:text-teal-900">Configure</Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card mt-7 p-0">
        <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold">Tutor Telegram delivery</h2></div>
        {tutors.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No tutors found.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {tutors.map((tutor) => (
              <div key={tutor.userId} className="flex items-center justify-between gap-4 px-5 py-4">
                <p className="truncate font-semibold">{tutor.user.name}</p>
                <Link href={`/admin/reports?modal=tutor-chat&tutorId=${tutor.userId}`} className="shrink-0 text-sm font-semibold text-teal-700 hover:text-teal-900">Configure</Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {params.modal === "settings" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section className="card max-h-[90vh] w-full max-w-lg overflow-y-auto">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Report settings</h2><Link href="/admin/reports" aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-xl">×</Link></div>
            <form action={updateReportSettings} className="mt-5 space-y-4"><label>Delivery channel<select name="channel" defaultValue={settings?.defaultReportChannel || "NONE"}><option value="NONE">Disabled</option><option value="TELEGRAM">Telegram</option></select></label><label>Frequency<select name="frequency" defaultValue={settings?.defaultReportFrequency || "MONTHLY"}><option value="DAILY">Daily</option><option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option></select></label><label className="flex items-center gap-3"><input type="checkbox" name="payAfterCollection" defaultChecked={settings?.payAfterCollection || false} className="h-4 w-4" /><span>Pay tutors after parent collection</span></label><button className="btn" type="submit">Save settings</button></form>
          </section>
        </div>
      )}

      {params.modal === "chats" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section className="card max-h-[90vh] w-full max-w-lg overflow-y-auto">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Telegram chat IDs</h2><Link href="/admin/reports" aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-xl">×</Link></div>
            <div className="mt-5 divide-y divide-slate-100">{parents.map((parent) => (<form key={parent.userId} action={updateParentTelegram} className="flex items-end gap-3 py-3"><input type="hidden" name="parentId" value={parent.userId} /><label className="min-w-0 flex-1">{parent.user.name}<input name="chatId" defaultValue={parent.telegramChatId || ""} placeholder="Telegram chat ID" /></label><button className="btn btn-secondary" type="submit">Save</button></form>))}</div>
          </section>
        </div>
      )}

      {params.modal === "tutor-chat" && selectedTutor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section className="card max-h-[90vh] w-full max-w-md overflow-y-auto">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Configure tutor Telegram</h2><Link href="/admin/reports" aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-xl">×</Link></div>
            <form action={updateTutorTelegram} className="mt-5 space-y-4"><input type="hidden" name="tutorId" value={selectedTutor.userId} /><p className="font-semibold">{selectedTutor.user.name}</p><label>Telegram chat ID<input name="chatId" defaultValue={selectedTutor.telegramChatId || ""} placeholder="Telegram chat ID" /></label><button className="btn" type="submit">Save chat</button></form>
          </section>
        </div>
      )}

      {params.modal === "chat" && selectedParent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section className="card max-h-[90vh] w-full max-w-md overflow-y-auto">
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Configure Telegram</h2><Link href="/admin/reports" aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-xl">×</Link></div>
            <form action={updateParentTelegram} className="mt-5 space-y-4"><input type="hidden" name="parentId" value={selectedParent.userId} /><p className="font-semibold">{selectedParent.user.name}</p><label>Telegram chat ID<input name="chatId" defaultValue={selectedParent.telegramChatId || ""} placeholder="Telegram chat ID" /></label><button className="btn" type="submit">Save chat</button></form>
          </section>
        </div>
      )}
    </div>
  );
}
