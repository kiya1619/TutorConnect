"use client";

import Link from "next/link";
import type { Role } from "@prisma/client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const roleLinks: Record<Role, { label: string; href: string }[]> = {
  ADMIN: [
    { label: "Dashboard", href: "/admin" },
    { label: "Analysis", href: "/admin/analysis" },
    { label: "Tutors", href: "/admin/tutors" },
    { label: "Parents", href: "/admin/parents" },
    { label: "Tutor requests", href: "/admin/requests" },
    { label: "Contracts", href: "/admin/contracts" },
    { label: "Session reviews", href: "/admin/sessions" },
    { label: "Finance", href: "/admin/finance" },
    { label: "Reports", href: "/admin/reports" },
    { label: "Database", href: "/admin/database" },
    { label: "Login IP history", href: "/admin/login-activity" },
  ],
  PARENT: [
    { label: "Dashboard", href: "/parent" },
    { label: "My children", href: "/parent/children" },
    { label: "My requests", href: "/parent/requests" },
    { label: "My tutors", href: "/parent/tutors" },
    { label: "Session history", href: "/parent/sessions" },
  ],
  TUTOR: [
    { label: "My contracts", href: "/tutor/contracts" },
    { label: "My logs", href: "/tutor/logs" },
    { label: "Log a session", href: "/tutor/log" },
    { label: "Earnings", href: "/tutor/earnings" },
  ],
};

export default function AppSidebar({ role }: { role: Role }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const toggle = () => setCollapsed((value) => !value);
    window.addEventListener("tutorconnect:toggle-sidebar", toggle);
    return () => window.removeEventListener("tutorconnect:toggle-sidebar", toggle);
  }, []);

  return (
    <aside className={`app-sidebar ${collapsed ? "app-sidebar-collapsed lg:w-20" : "lg:w-72"} border-b border-slate-700 bg-slate-900 text-slate-100 lg:fixed lg:bottom-0 lg:left-0 lg:top-[76px] lg:z-40 lg:border-b-0 lg:border-r`}>
      <div className={`flex h-full flex-col px-4 py-3 lg:py-5 ${collapsed ? "lg:px-2" : "lg:px-5"}`}>
        <button type="button" aria-expanded={mobileOpen} aria-controls="workspace-navigation" onClick={() => setMobileOpen((open) => !open)} className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-sm font-semibold text-slate-100 hover:bg-slate-800 lg:hidden">
          <span>{role.toLowerCase()} workspace</span><span aria-hidden="true" className="text-lg">{mobileOpen ? "−" : "+"}</span>
        </button>
        <div className={`hidden items-center ${collapsed ? "justify-center" : "justify-end"} lg:flex`}>
          <button type="button" aria-label="Toggle sidebar width" onClick={() => setCollapsed((value) => !value)} className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg></button>
        </div>
        {!collapsed && <p className="hidden px-3 pt-4 text-xs font-bold uppercase tracking-[.16em] text-slate-400 lg:block">{role.toLowerCase()} workspace</p>}
        <nav id="workspace-navigation" aria-label="Workspace navigation" className={`${mobileOpen ? "grid" : "hidden"} gap-1 pt-2 lg:mt-3 lg:grid lg:pt-0`}>
          {roleLinks[role].map(({ label, href }) => (
            <Link key={href} href={href} title={collapsed ? label : undefined} aria-label={label} aria-current={pathname === href ? "page" : undefined} onClick={() => setMobileOpen(false)} className={`rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 hover:text-teal-200 aria-[current=page]:bg-slate-800 aria-[current=page]:text-teal-200 ${collapsed ? "lg:px-2 lg:text-center" : ""}`}>
              {collapsed ? <><span className="lg:hidden">{label}</span><span className="hidden lg:inline">{label.slice(0, 1)}</span></> : label}
            </Link>
          ))}
          <Link href="/messages" title={collapsed ? "Messages" : undefined} onClick={() => setMobileOpen(false)} className={`rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 hover:text-teal-200 ${collapsed ? "lg:px-2 lg:text-center" : ""}`}><span className={collapsed ? "hidden lg:inline" : ""}>{collapsed ? "M" : "Messages"}</span>{collapsed && <span className="lg:hidden">Messages</span>}</Link>
          {role !== "ADMIN" && <Link href="/contact" title={collapsed ? "Contact us" : undefined} onClick={() => setMobileOpen(false)} className={`rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 hover:text-teal-200 ${collapsed ? "lg:px-2 lg:text-center" : ""}`}><span className={collapsed ? "hidden lg:inline" : ""}>{collapsed ? "C" : "Contact us"}</span>{collapsed && <span className="lg:hidden">Contact us</span>}</Link>}
        </nav>
      </div>
    </aside>
  );
}
