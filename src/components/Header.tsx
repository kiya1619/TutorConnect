import { currentUser } from "@/lib/access";
import { getNotificationState } from "@/lib/notifications";
import PublicNavbar from "./PublicNavbar";
import AppSidebar from "./AppSidebar";
import { logout } from "@/actions/auth";
import Link from "next/link";
import NotificationMenu from "./NotificationMenu";
import IdleSessionTimeout from "./IdleSessionTimeout";

export default async function Header() {
  const user = await currentUser();
  if (!user) return <PublicNavbar user={null} />;

  const notificationState = await getNotificationState(user.id, user.role);
  const count = notificationState.notificationCount;
  const recentNotifications = notificationState.notifications.slice(0, 5);

  return (
    <>
      <IdleSessionTimeout />
      <header className="sticky top-0 z-50 flex min-h-[76px] items-center gap-3 border-b border-slate-200 bg-white px-5 shadow-sm">
        <Link href="/dashboard" aria-label="አስተማሪ ለልጄ dashboard" className="mr-auto flex shrink-0 items-center gap-2">
          <img src="/logo.png" alt="" width={46} height={46} className="h-11 w-11 rounded-xl object-contain" />
          <span className="text-base font-bold text-slate-900 sm:text-lg">አስተማሪ ለልጄ</span>
        </Link>
        <details className="relative">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 hover:border-teal-200 hover:bg-teal-50 sm:gap-3 sm:px-3">
            <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-800 ring-1 ring-teal-200">
              {user.name.trim().charAt(0).toUpperCase() || "U"}
            </span>
            <span className="min-w-0 text-left leading-tight">
              <span className="block max-w-28 truncate text-xs font-bold text-slate-800 sm:max-w-36 sm:text-sm">{user.name}</span>
              <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[.12em] text-teal-700">{user.role.toLowerCase()}</span>
            </span>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-slate-500" fill="currentColor"><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.51a.75.75 0 0 1-1.08 0l-4.25-4.51a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" /></svg>
          </summary>
          <div className="absolute right-0 top-full z-[60] mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
            {user.role === "TUTOR" && <Link href="/tutor" className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-800">My profile</Link>}
            <form action={logout}><button type="submit" className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700">Sign out</button></form>
          </div>
        </details>
        <NotificationMenu count={count} notifications={recentNotifications} />
      </header>
      <AppSidebar role={user.role} />
    </>
  );
}
