"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import ChatWindow from "@/components/ChatWindow";
import type { ChatMessage } from "@/actions/messages";

type SidebarConversation = {
  id: string;
  peerName: string;
  peerRole: string;
  preview: string;
  updatedAt: string | null;
  unreadCount: number;
};

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function dateLabel(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return new Intl.DateTimeFormat([], { hour: "numeric", minute: "2-digit" }).format(date);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return new Intl.DateTimeFormat([], { month: "short", day: "numeric" }).format(date);
}

export default function ConversationWorkspace({ conversations, activeId, currentUserId, peerName, peerRole, initialMessages }: { conversations: SidebarConversation[]; activeId: string; currentUserId: string; peerName: string; peerRole: string; initialMessages: ChatMessage[] }) {
  const [query, setQuery] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const term = query.trim().toLocaleLowerCase();
  const visible = useMemo(() => conversations.filter((conversation) => {
    if (unreadOnly && conversation.unreadCount === 0) return false;
    return !term || `${conversation.peerName} ${conversation.peerRole} ${conversation.preview}`.toLocaleLowerCase().includes(term);
  }), [conversations, term, unreadOnly]);

  return <div className="mx-auto max-w-[1500px] px-3 py-4 sm:px-5 sm:py-6">
    <div className="grid items-stretch gap-4 lg:grid-cols-[330px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]">
      <aside className="flex max-h-[290px] min-h-[240px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-900/[.045] lg:max-h-[min(78vh,850px)] lg:min-h-[600px]">
        <div className="border-b border-slate-100 px-4 pb-3 pt-4 sm:px-5 sm:pt-5"><div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.17em] text-teal-700">አስተማሪ ለልጄ</p><h1 className="mt-1 text-xl font-bold tracking-tight text-slate-950">Chats</h1></div><Link href="/messages" className="rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-teal-50 hover:text-teal-800">Inbox</Link></div>
          <label className="mt-4 flex h-10 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-slate-400 transition focus-within:border-teal-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-teal-100"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search chats…" className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"/></label>
          <div className="mt-3 flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">{visible.length} conversations</span><button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly((value) => !value)} className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${unreadOnly ? "bg-teal-100 text-teal-800" : "text-slate-500 hover:bg-slate-100"}`}>Unread only</button></div>
        </div>
        <nav aria-label="Conversations" className="min-h-0 flex-1 overflow-y-auto p-2 sm:p-3">
          {visible.length ? <div className="space-y-1">{visible.map((conversation) => { const active = conversation.id === activeId; return <Link key={conversation.id} href={`/messages/${conversation.id}`} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-2xl p-3 transition ${active ? "bg-teal-700 text-white shadow-md shadow-teal-900/15" : "hover:bg-teal-50"}`}><span className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xs font-extrabold ring-1 ${active ? "bg-white/15 text-white ring-white/15" : "bg-gradient-to-br from-slate-100 to-teal-100 text-teal-900 ring-slate-200/70"}`}>{initials(conversation.peerName)}<span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 ${active ? "border-teal-700 bg-emerald-300" : "border-white bg-emerald-400"}`} aria-label="Available"/></span><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className={`truncate text-sm ${active || conversation.unreadCount ? "font-bold" : "font-semibold"}`}>{conversation.peerName}</span><span className={`shrink-0 text-[10px] ${active ? "text-teal-100" : conversation.unreadCount ? "font-semibold text-teal-700" : "text-slate-400"}`}>{dateLabel(conversation.updatedAt)}</span></span><span className="mt-1 flex items-center justify-between gap-2"><span className={`truncate text-xs ${active ? "text-teal-50/85" : conversation.unreadCount ? "font-semibold text-slate-700" : "text-slate-500"}`}>{conversation.preview || "Start the conversation"}</span>{conversation.unreadCount > 0 && <span className={`inline-flex min-h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${active ? "bg-white text-teal-800" : "bg-teal-600 text-white"}`}>{conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}</span>}</span></span></Link>; })}</div> : <div className="px-5 py-12 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">⌕</span><p className="mt-3 text-sm font-semibold text-slate-800">{unreadOnly ? "No unread chats" : "No matching chats"}</p><p className="mt-1 text-xs text-slate-500">Try a different search or show all conversations.</p></div>}
        </nav>
        <div className="flex items-center gap-2 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400"><span className="h-2 w-2 rounded-full bg-emerald-400"/> Private conversations in your tutoring network</div>
      </aside>
      <div className="min-w-0"><ChatWindow conversationId={activeId} currentUserId={currentUserId} peerName={peerName} peerRole={peerRole} initialMessages={initialMessages}/></div>
    </div>
  </div>;
}
