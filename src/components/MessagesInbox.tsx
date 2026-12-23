"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type ConversationItem = {
  id: string;
  peerId: string;
  peerName: string;
  peerRole: string;
  preview: string;
  updatedAt: string | null;
  unreadCount: number;
};

type ContactItem = { id: string; name: string; role: string };

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function formatDate(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return new Intl.DateTimeFormat([], { hour: "numeric", minute: "2-digit" }).format(date);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return new Intl.DateTimeFormat([], { month: "short", day: "numeric" }).format(date);
}

export default function MessagesInbox({ conversations, contacts, role }: { conversations: ConversationItem[]; contacts: ContactItem[]; role: string }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const term = query.trim().toLocaleLowerCase();
  const filteredConversations = useMemo(() => conversations.filter((item) => {
    if (filter === "unread" && item.unreadCount === 0) return false;
    return !term || `${item.peerName} ${item.peerRole} ${item.preview}`.toLocaleLowerCase().includes(term);
  }), [conversations, filter, term]);
  const filteredContacts = useMemo(() => contacts.filter((item) => !term || `${item.name} ${item.role}`.toLocaleLowerCase().includes(term)), [contacts, term]);
  const totalUnread = conversations.reduce((count, item) => count + item.unreadCount, 0);

  return <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 md:py-10">
    <header className="mb-7 flex flex-wrap items-end justify-between gap-5">
      <div className="flex items-center gap-4"><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-cyan-500 text-white shadow-lg shadow-teal-900/15"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /></svg></span><div><p className="text-sm font-bold uppercase tracking-[.16em] text-teal-700">አስተማሪ ለልጄ inbox</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Messages</h1><p className="mt-1 text-sm text-slate-500">Tutoring conversations, all in one place.</p></div></div>
      <div className="flex items-center gap-3"><div className="hidden rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm sm:block"><span className="text-lg font-bold text-slate-900">{conversations.length}</span><span className="ml-2 text-sm text-slate-500">chats</span></div>{totalUnread > 0 && <div className="rounded-2xl border border-teal-100 bg-teal-50 px-4 py-2.5"><span className="text-lg font-bold text-teal-800">{totalUnread}</span><span className="ml-2 text-sm text-teal-700">unread</span></div>}</div>
    </header>

    <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(360px,0.92fr)_minmax(0,1.45fr)]">
      <section className="flex min-h-[620px] flex-col overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-xl shadow-slate-900/[.045]">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-950">Your chats</h2><p className="mt-0.5 text-xs text-slate-500">Search conversations and people</p></div><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-500"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></span></div>
          <label className="mt-5 flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-slate-400 transition focus-within:border-teal-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-teal-100"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search chats or people…" className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"/><kbd className="hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 sm:inline">⌕</kbd></label>
          <div className="mt-4 flex rounded-xl bg-slate-100 p-1"><button type="button" onClick={() => setFilter("all")} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${filter === "all" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>All chats <span className="ml-1 text-xs text-slate-400">{conversations.length}</span></button><button type="button" onClick={() => setFilter("unread")} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${filter === "unread" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>Unread <span className="ml-1 text-xs text-slate-400">{totalUnread}</span></button></div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 sm:p-3">
          {filteredConversations.length ? <div className="space-y-1">{filteredConversations.map((item) => <Link key={item.id} href={`/messages/${item.id}`} className={`group flex items-center gap-3 rounded-2xl p-3 transition hover:bg-teal-50/80 ${item.unreadCount ? "bg-teal-50/45" : ""}`}><span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-teal-100 text-sm font-extrabold text-teal-900 ring-1 ring-slate-200/70">{initials(item.peerName)}<span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" aria-label="Available"/></span><span className="min-w-0 flex-1"><span className="flex items-center gap-2"><span className={`truncate text-sm ${item.unreadCount ? "font-bold text-slate-950" : "font-semibold text-slate-800"}`}>{item.peerName}</span><span className="hidden rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500 sm:inline">{item.peerRole}</span></span><span className={`mt-1 block truncate text-xs ${item.unreadCount ? "font-semibold text-slate-700" : "text-slate-500"}`}>{item.preview || "Start the conversation"}</span></span><span className="flex shrink-0 flex-col items-end gap-1.5"><span className={`text-[10px] ${item.unreadCount ? "font-semibold text-teal-700" : "text-slate-400"}`}>{formatDate(item.updatedAt)}</span>{item.unreadCount > 0 && <span className="flex min-h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1.5 text-[10px] font-bold text-white">{item.unreadCount > 99 ? "99+" : item.unreadCount}</span>}</span></Link>)}</div> : <div className="grid min-h-64 place-items-center px-6 text-center"><div><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></span><p className="mt-3 font-semibold text-slate-800">{filter === "unread" ? "You’re all caught up" : term ? "No matching chats" : "No chats yet"}</p><p className="mt-1 text-sm text-slate-500">{term ? "Try another name or search term." : "Start a conversation with a tutoring contact."}</p></div></div>}
        </div>
        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400"><span className="inline-block h-2 w-2 rounded-full bg-emerald-400"/> <span className="ml-1">Your tutoring network</span></div>
      </section>

      <section className="relative flex min-h-[620px] flex-col overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-xl shadow-slate-900/[.045]">
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 px-7 py-8 text-white sm:px-9 sm:py-10"><div aria-hidden="true" className="absolute -right-10 -top-24 h-72 w-72 rounded-full border border-white/10"/><div aria-hidden="true" className="absolute -bottom-32 right-1/3 h-60 w-60 rounded-full bg-teal-400/10 blur-3xl"/><div className="relative"><span className="inline-flex items-center gap-2 rounded-full border border-teal-200/20 bg-teal-300/10 px-3 py-1.5 text-xs font-semibold text-teal-100"><span className="h-1.5 w-1.5 rounded-full bg-teal-300"/>Secure direct messages</span><h2 className="mt-4 max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">Good conversations make great learning.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">Connect with parents, tutors, and your tutoring team without leaving አስተማሪ ለልጄ.</p></div></div>
        <div className="flex-1 p-5 sm:p-7"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-teal-700">People</p><h3 className="mt-1 text-xl font-bold text-slate-950">{role === "ADMIN" ? "Find someone to message" : "Your tutoring contacts"}</h3><p className="mt-1 text-sm text-slate-500">{role === "ADMIN" ? "Search any active account." : "People connected through your tutoring contracts."}</p></div><span className="rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">{filteredContacts.length} {term ? "matches" : "contacts"}</span></div>
          {filteredContacts.length ? <div className="mt-5 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">{filteredContacts.map((contact) => <Link key={contact.id} href={`/messages/new?userId=${contact.id}`} className="group flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 transition hover:-translate-y-0.5 hover:border-teal-200 hover:bg-teal-50/50 hover:shadow-md"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-50 to-cyan-100 text-sm font-bold text-teal-900">{initials(contact.name)}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-800">{contact.name}</span><span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wide text-slate-400">{contact.role.toLowerCase()}</span></span><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-400 transition group-hover:bg-teal-700 group-hover:text-white"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/></svg></span></Link>)}</div> : <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center"><p className="font-semibold text-slate-800">{term ? "No people found" : "No contacts available yet"}</p><p className="mt-1 text-sm text-slate-500">{term ? "Try a different search." : "Contacts appear here when you have a tutoring connection."}</p></div>}
          <div className="mt-7 rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 to-cyan-50 p-4 sm:p-5"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm">✦</span><div><p className="text-sm font-bold text-slate-900">A thoughtful space to connect</p><p className="mt-1 text-sm leading-6 text-slate-600">Share lesson updates, coordinate schedules, and keep important tutoring conversations together.</p></div></div></div>
        </div>
      </section>
    </div>
  </div>;
}
