"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { markNotificationRead } from "@/actions/notifications";

type Notification = {
  key: string;
  label: string;
  message?: string;
  count: number;
  href: string;
  notificationId?: string;
  unreadCount: number;
};

export default function NotificationMenu({ count, notifications }: { count: number; notifications: Notification[] }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) setOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div ref={menuRef} className="relative">
      <button type="button" aria-label="Notifications" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex cursor-pointer items-center rounded-xl px-3 py-2 text-slate-700 hover:bg-teal-50 hover:text-teal-800">
        <span className="relative inline-flex">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
          {count > 0 && <span className="absolute -right-2 -top-2 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{count > 99 ? "99+" : count}</span>}
        </span>
      </button>
      {open && <div className="absolute right-0 top-full z-[60] mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-800 shadow-xl">
        <div className="border-b border-slate-100 px-4 py-3"><p className="font-bold">Recent notifications</p></div>
        <div className="divide-y divide-slate-100">
          {notifications.length ? notifications.map((item) => (
            <form key={item.key} action={markNotificationRead}>
              <input type="hidden" name="category" value={item.key} />
              <input type="hidden" name="count" value={item.count} />
              <input type="hidden" name="href" value={item.href} />
              {item.notificationId && <input type="hidden" name="notificationId" value={item.notificationId} />}
              <button type="submit" className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm hover:bg-slate-50">
                <span className="min-w-0"><span className="block font-medium">{item.label}</span>{item.message && <span className="mt-1 block line-clamp-2 text-xs text-slate-500">{item.message}</span>}</span>
                {item.unreadCount > 0 ? <span className="shrink-0 rounded-full bg-teal-100 px-2 py-1 text-xs font-bold text-teal-800">{item.unreadCount}</span> : <span className="shrink-0 text-xs text-slate-400">Read</span>}
              </button>
            </form>
          )) : <p className="px-4 py-6 text-center text-sm text-slate-500">No notifications available.</p>}
        </div>
        <Link href="/notifications" onClick={() => setOpen(false)} className="block border-t border-slate-100 px-4 py-3 text-center text-sm font-semibold text-teal-700 hover:bg-teal-50">See all notifications</Link>
      </div>}
    </div>
  );
}
