"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchChatMessages, sendChatMessage, type ChatMessage } from "@/actions/messages";

const emojis = ["🙂", "👍", "🙏", "🎉", "❤️"];

export default function ChatWindow({ conversationId, currentUserId, peerName, peerRole, initialMessages }: { conversationId: string; currentUserId: string; peerName: string; peerRole: string; initialMessages: ChatMessage[] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const refresh = useCallback(async () => {
    const next = await fetchChatMessages(conversationId);
    setMessages(next);
  }, [conversationId]);

  useEffect(() => {
    const timer = window.setInterval(() => { void refresh(); }, 3000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    const result = await sendChatMessage(conversationId, body);
    if (result.ok) {
      setDraft("");
      await refresh();
    } else setError(result.error);
    setSending(false);
  }

  return <section className="flex h-[min(76vh,780px)] min-h-[480px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5">
    <header className="flex items-center gap-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-5 py-4 sm:px-6"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-100 to-cyan-100 text-lg font-bold text-teal-900">{peerName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><div className="min-w-0 flex-1"><h1 className="truncate font-bold text-slate-950">{peerName}</h1><p className="mt-0.5 text-xs font-semibold capitalize text-slate-500">{peerRole} · private conversation</p></div><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500" />Chat</span></header>
    <div className="flex-1 space-y-4 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-50/50 via-white to-slate-50 px-4 py-5 sm:px-6">{messages.length ? messages.map((message) => { const mine = message.senderId === currentUserId; return <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}><div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[72%] ${mine ? "rounded-br-md bg-teal-700 text-white" : "rounded-bl-md border border-slate-200 bg-white text-slate-800"}`}><p className="whitespace-pre-wrap break-words text-sm leading-6">{message.body}</p><div className={`mt-1.5 flex items-center justify-end gap-1.5 text-[10px] ${mine ? "text-teal-100" : "text-slate-400"}`}><time dateTime={message.createdAt}>{new Intl.DateTimeFormat([], { hour: "numeric", minute: "2-digit" }).format(new Date(message.createdAt))}</time>{mine && <span aria-label={message.readAt ? "Seen" : "Sent"}>{message.readAt ? "✓✓ Seen" : "✓ Sent"}</span>}</div></div></div>; }) : <div className="grid h-full place-items-center"><div className="text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl">✉</span><p className="mt-3 font-bold text-slate-800">Say hello to {peerName}</p><p className="mt-1 text-sm text-slate-500">Your messages are private to this conversation.</p></div></div>}<div ref={bottomRef} /></div>
    <footer className="border-t border-slate-100 bg-white p-4 sm:p-5"><div className="mb-2 flex items-center gap-1">{emojis.map((emoji) => <button key={emoji} type="button" onClick={() => setDraft((value) => `${value}${emoji}`)} className="rounded-lg p-1.5 text-lg transition hover:bg-slate-100" aria-label={`Add ${emoji}`}>{emoji}</button>)}<span className="ml-auto text-xs text-slate-400">{draft.length}/4000</span></div><div className="flex items-end gap-2"><textarea value={draft} onChange={(event) => setDraft(event.target.value.slice(0, 4000))} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} placeholder="Write a message…" rows={2} className="min-h-12 flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-4 focus:ring-teal-100" /><button type="button" disabled={!draft.trim() || sending} onClick={() => void send()} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-teal-700 px-4 font-bold text-white shadow-md shadow-teal-900/15 transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">{sending ? "Sending…" : "Send"}<span aria-hidden="true">➤</span></button></div>{error && <p role="alert" className="mt-2 text-sm font-medium text-red-600">{error}</p>}<p className="mt-2 text-center text-[11px] text-slate-400">Enter to send · Shift + Enter for a new line</p></footer>
  </section>;
}
