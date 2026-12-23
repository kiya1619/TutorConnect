import { notFound } from "next/navigation";
import { requireUser } from "@/lib/access";
import { db } from "@/lib/db";
import { canMessage, startConversation } from "@/actions/messages";

export default async function NewConversationPage({ searchParams }: { searchParams: Promise<{ userId?: string }> }) {
  const user = await requireUser();
  const { userId } = await searchParams;
  if (!userId || !(await canMessage(user.id, userId))) notFound();
  const contact = await db.user.findUnique({ where: { id: userId }, select: { id: true, name: true, role: true } });
  if (!contact) notFound();
  return <div className="mx-auto max-w-xl px-5 py-12"><div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-lg"><p className="text-sm font-bold uppercase tracking-[.16em] text-teal-700">New conversation</p><h1 className="mt-2 text-3xl font-bold text-slate-950">Message {contact.name}</h1><p className="mt-3 leading-7 text-slate-600">Start a private conversation with this {contact.role.toLowerCase()}.</p><form action={startConversation} className="mt-7"><input type="hidden" name="userId" value={contact.id} /><button className="w-full rounded-xl bg-teal-700 px-5 py-3.5 font-bold text-white shadow-lg shadow-teal-900/15 hover:bg-teal-800">Open chat <span aria-hidden="true">→</span></button></form></div></div>;
}
