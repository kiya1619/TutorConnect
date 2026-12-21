import Link from "next/link";
import { currentUser } from "@/lib/access";
import { logout } from "@/actions/auth";
import { markNotificationRead } from "@/actions/notifications";
import { getNotificationState } from "@/lib/notifications";

const roleLinks = {
  ADMIN: [
    ["Dashboard", "/admin"],
    ["Analysis", "/admin/analysis"],
    ["All tutors", "/admin/tutors"],
    ["Parents", "/admin/parents"],
    ["Tutor requests", "/admin/requests"],
    ["Contracts", "/admin/contracts"],
    ["Session reviews", "/admin/sessions"],
    ["Finance", "/admin/finance"],
    ["Reports", "/admin/reports"],
  ],
  PARENT: [
    ["Dashboard", "/parent"],
    ["My children", "/parent/children"],
    ["My requests", "/parent/requests"],
    ["My tutors", "/parent/tutors"],
    ["Session history", "/parent/sessions"],
  ],
  TUTOR: [
    ["Overview", "/tutor"],
    ["My contracts", "/tutor/contracts"],
    ["My logs", "/tutor/logs"],
    ["Earnings", "/tutor/earnings"],
  ],
} as const;

export default async function AppSidebar() {
  const user = await currentUser();
  const notificationState = user
    ? await getNotificationState(user.id, user.role)
    : null;

  const recentNotifications =
    notificationState?.notifications.slice(0, 5) || [];
  const notificationCount =
    notificationState?.notificationCount || 0;

  if (!user) {
    return (
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <img
              src="/logo.png"
              alt="አስተማሪ ለልጄ"
              width={44}
              height={44}
              className="h-11 w-11 rounded-xl object-contain"
            />

            <span className="text-xl font-bold tracking-tight">
              አስተማሪ <span className="text-teal-700">ለልጄ</span>
            </span>
          </Link>

          <nav className="flex flex-wrap items-center gap-4 text-sm">
            <Link href="/login" className="font-medium">
              Sign in
            </Link>

            <Link href="/contact" className="font-medium">
              Contact
            </Link>

            <Link
              href="/register/tutor"
              className="font-semibold text-teal-700"
            >
              Become a tutor
            </Link>

            <Link href="/register/parent" className="btn">
              Find a tutor
            </Link>
          </nav>
        </div>
      </header>
    );
  }

  const links = roleLinks[user.role];

  return (
    <aside className="app-sidebar border-b border-slate-700 bg-slate-900 text-slate-100 lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:w-72 lg:border-b-0 lg:border-r lg:border-slate-700">
      <div className="flex h-full flex-col px-5 py-5">
        <Link href="/" className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="አስተማሪ ለልጄ"
            width={44}
            height={44}
            className="h-11 w-11 rounded-xl object-contain"
          />

          <span className="text-xl font-bold tracking-tight text-white">
            አስተማሪ <span className="text-teal-300">ለልጄ</span>
          </span>
        </Link>

        <div className="mt-6 flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-800 p-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-300 font-bold text-slate-950">
            {user.name.charAt(0).toUpperCase()}
          </span>

          <div className="min-w-0">
            <p className="truncate font-semibold text-white">
              {user.name}
            </p>
            <p className="text-xs uppercase tracking-wide text-slate-400">
              {user.role.toLowerCase()}
            </p>
          </div>
        </div>

        <nav className="mt-6 flex flex-wrap gap-2 lg:flex-col">
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 hover:text-teal-200"
            >
              {label}
            </Link>
          ))}

          <Link
            href="/contact"
            className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 hover:text-teal-200"
          >
            Contact us
          </Link>

          {user.role === "TUTOR" && (
            <Link
              href="/tutor/log"
              className="rounded-lg bg-teal-400 px-3 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-300"
            >
              + Log a session
            </Link>
          )}

          {user.role === "PARENT" && (
            <Link
              href="/parent/requests/new"
              className="rounded-lg bg-teal-400 px-3 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-300"
            >
              + Request a tutor
            </Link>
          )}
        </nav>

        <div className="mt-5 border-t border-slate-700 pt-5 lg:mt-auto">
          <details className="notification-menu relative">
            <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800 hover:text-teal-200">
              <span className="relative">
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>

                {notificationCount > 0 && (
                  <span className="absolute -right-2 -top-2 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                    {notificationCount > 99 ? "99+" : notificationCount}
                  </span>
                )}
              </span>
              Notifications
            </summary>

            <div className="absolute bottom-full left-0 z-50 mb-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-slate-700 bg-slate-900 text-slate-100 shadow-xl lg:left-full lg:bottom-0 lg:ml-2 lg:mb-0">
              <div className="border-b border-slate-700 px-4 py-3">
                <p className="font-bold text-white">Recent notifications</p>
              </div>

              <div className="divide-y divide-slate-700">
                {recentNotifications.length > 0 ? (
                  recentNotifications.map((item) => (
                    <form
                      key={item.key}
                      action={markNotificationRead}
                      className="m-0"
                    >
                      <input type="hidden" name="category" value={item.key} />
                      <input type="hidden" name="count" value={item.count} />
                      <input type="hidden" name="href" value={item.href} />
                      <button
                        type="submit"
                        className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-slate-200 hover:bg-slate-800"
                      >
                        <span>{item.label}</span>
                        {item.unreadCount > 0 ? (
                          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-teal-100 px-1.5 text-xs font-bold text-teal-800">
                            {item.unreadCount}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Read
                          </span>
                        )}
                      </button>
                    </form>
                  ))
                ) : (
                  <p className="px-4 py-6 text-center text-sm text-slate-400">
                    No notifications available.
                  </p>
                )}
              </div>

              <Link
                href="/notifications"
                className="block border-t border-slate-700 px-4 py-3 text-center text-sm font-semibold text-teal-300 hover:bg-slate-800"
              >
                View all notifications
              </Link>
            </div>
          </details>

          <form action={logout} className="mt-2">
            <button
              type="submit"
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-300 hover:bg-red-950 hover:text-red-300"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
