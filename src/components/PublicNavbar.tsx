"use client";

import Link from "next/link";
import { useState } from "react";
import { logout } from "@/actions/auth";

type User = { name: string; role: "ADMIN" | "PARENT" | "TUTOR" };

const dashboardLinks: Record<User["role"], { label: string; href: string }[]> = {
  ADMIN: [
    { label: "Dashboard", href: "/admin" },
    { label: "Parents", href: "/admin/parents" },
    { label: "Tutors", href: "/admin/tutors" },
    { label: "Requests", href: "/admin/requests" },
  ],
  PARENT: [
    { label: "Dashboard", href: "/parent" },
    { label: "Tutors", href: "/parent/tutors" },
    { label: "Requests", href: "/parent/requests" },
    { label: "Sessions", href: "/parent/sessions" },
  ],
  TUTOR: [
    { label: "Dashboard", href: "/tutor" },
    { label: "Contracts", href: "/tutor/contracts" },
    { label: "Sessions", href: "/tutor/sessions" },
    { label: "Earnings", href: "/tutor/earnings" },
  ],
};

export default function PublicNavbar({ user }: { user: User | null }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const links = user ? dashboardLinks[user.role] : null;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 shadow-[0_6px_24px_rgba(15,23,42,.04)] backdrop-blur-xl">
      <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-5">
        <Link href={user ? "/dashboard" : "/"} className="group flex min-w-0 items-center gap-3" onClick={() => setMenuOpen(false)}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 to-cyan-100 ring-1 ring-teal-100 transition group-hover:scale-105"><img src="/logo.png" alt="" width={38} height={38} className="h-9 w-9 object-contain" /></span>
          <span className="min-w-0"><span className="block truncate text-lg font-extrabold tracking-tight text-slate-950 sm:text-xl">አስተማሪ <span className="text-teal-700">ለልጄ</span></span><span className="hidden text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500 sm:block">Learning, connected</span></span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {links ? (
            <>
              {links.map((link) => <Link key={link.href} href={link.href} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-800">{link.label}</Link>)}
              <Link href="/messages" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-800">Messages</Link>
              <Link href="/notifications" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-800">Notifications</Link>
              <span className="ml-2 max-w-32 truncate text-sm font-medium text-slate-500">{user?.name}</span>
              <form action={logout}><button className="ml-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-800">Sign out</button></form>
            </>
          ) : (
            <>
              <Link href="/" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-800">Home</Link>
              <Link href="/contact" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-800">Contact</Link>
              <Link href="/register/tutor" className="ml-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50">Teach with us</Link>
              <Link href="/login" className="ml-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-800">Sign in</Link>
              <Link href="/register/parent" className="ml-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-teal-900/15 transition hover:-translate-y-0.5 hover:bg-teal-800">Find a tutor <span aria-hidden="true">→</span></Link>
            </>
          )}
        </nav>

        <button type="button" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-teal-300 hover:text-teal-800 lg:hidden">
          {menuOpen ? <span aria-hidden="true" className="text-2xl leading-none">×</span> : <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>}
        </button>
      </div>
      {menuOpen && <nav aria-label="Mobile navigation" className="border-t border-slate-100 bg-white px-5 pb-5 pt-3 shadow-lg lg:hidden"><div className="mx-auto grid max-w-7xl gap-1">
        {links ? <>
          {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-teal-50">{link.label}</Link>)}
          <Link href="/messages" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-teal-50">Messages</Link>
          <Link href="/notifications" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-teal-50">Notifications</Link>
          <form action={logout} className="mt-2 border-t border-slate-100 pt-3"><button className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">Sign out</button></form>
        </> : <>
          <Link href="/" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-teal-50">Home</Link>
          <Link href="/contact" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-teal-50">Contact</Link>
          <Link href="/register/tutor" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-teal-800 hover:bg-teal-50">Teach with us</Link>
          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4"><Link href="/login" onClick={() => setMenuOpen(false)} className="flex items-center justify-center rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">Sign in</Link><Link href="/register/parent" onClick={() => setMenuOpen(false)} className="flex items-center justify-center rounded-xl bg-teal-700 px-4 py-3 text-sm font-bold text-white">Find a tutor</Link></div>
        </>}
      </div></nav>}
    </header>
  );
}
