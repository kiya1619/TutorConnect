import Link from "next/link";
import { currentUser } from "@/lib/access";
import { db } from "@/lib/db";
import { cookies } from "next/headers";
import { logout } from "@/actions/auth";
import { markNotificationRead } from "@/actions/notifications";

export default async function Header() {
  const user = await currentUser();

  const cookieStore = await cookies();
  const readCookie = user
    ? cookieStore.get(`notifications_read_${user.id}`)?.value
    : undefined;

  let readBaselines: Record<string, number> = {};
  if (readCookie) {
    try {
      readBaselines = JSON.parse(readCookie);
    } catch {
      readBaselines = {};
    }
  }

  const notifications = user
    ? await (async () => {
        if (user.role === "ADMIN") {
          const [pendingTutors, openRequests, submittedSessions] =
            await Promise.all([
              db.tutor.count({ where: { status: "PENDING" } }),
              db.tutorRequest.count({ where: { status: "OPEN" } }),
              db.sessionLog.count({ where: { status: "SUBMITTED" } }),
            ]);

          return [
            {
              key: "pending-tutors",
              label: "Tutor applications awaiting review",
              count: pendingTutors,
              href: "/admin?status=PENDING" as const,
            },
            {
              key: "open-requests-admin",
              label: "Open tutor requests",
              count: openRequests,
              href: "/admin/requests" as const,
            },
            {
              key: "submitted-sessions",
              label: "Session submissions awaiting review",
              count: submittedSessions,
              href: "/admin/sessions" as const,
            },
          ];
        }

        if (user.role === "PARENT") {
          const [openRequests, activeContracts] = await Promise.all([
            db.tutorRequest.count({
              where: { parentId: user.id, status: "OPEN" },
            }),
            db.contract.count({
              where: { parentId: user.id, status: "ACTIVE" },
            }),
          ]);

          return [
            {
              key: "open-requests-parent",
              label: "Open tutor requests",
              count: openRequests,
              href: "/parent/requests" as const,
            },
            {
              key: "active-contracts-parent",
              label: "Active contracts",
              count: activeContracts,
              href: "/parent/tutors" as const,
            },
          ];
        }

        const [tutor, activeContracts, submittedSessions, reviewedSessions] = await Promise.all([
          db.tutor.findUnique({
            where: { userId: user.id },
            select: { status: true },
          }),
          db.contract.count({
            where: { tutorId: user.id, status: "ACTIVE" },
          }),
          db.sessionLog.count({
            where: {
              status: "SUBMITTED",
              contract: { tutorId: user.id },
            },
          }),
          db.sessionLog.count({
            where: {
              status: { in: ["APPROVED", "DISPUTED", "REJECTED"] },
              contract: { tutorId: user.id },
            },
          }),
        ]);

        return [
          {
            key: "tutor-status",
            label:
              tutor?.status === "PENDING"
                ? "Tutor application is pending review"
                : tutor?.status === "APPROVED"
                  ? "Tutor application is approved"
                  : "Tutor application needs attention",
            count:
              tutor?.status === "PENDING" || tutor?.status === "REJECTED"
                ? 1
                : 0,
            href: "/tutor" as const,
          },
          {
            key: "active-contracts-tutor",
            label: "Active contracts",
            count: activeContracts,
            href: "/tutor/contracts" as const,
          },
          {
            key: "submitted-sessions-tutor",
            label: "Session submissions awaiting review",
            count: submittedSessions,
            href: "/tutor/logs?status=SUBMITTED" as const,
          },
          {
            key: "reviewed-sessions-tutor",
            label: "Session decisions",
            count: reviewedSessions,
            href: "/tutor/logs" as const,
          },
        ];
      })()
    : [];

  const unreadNotifications = notifications
    .map((item) => {
      const baseline = readBaselines[item.key] || 0;
      const unreadCount = item.count < baseline
        ? 0
        : Math.max(0, item.count - baseline);

      return { ...item, unreadCount };
    })
    .filter((item) => item.unreadCount > 0);

  const notificationCount = unreadNotifications.reduce(
    (total, item) => total + item.unreadCount,
    0
  );

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">

        <Link
          href="/"
          className="flex items-center gap-2"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-xl font-bold text-white">
            T
          </span>

          <span className="text-xl font-bold tracking-tight">
            Tutor<span className="text-teal-700">Connect</span>
          </span>
        </Link>

        <nav className="flex flex-wrap items-center gap-4 text-sm">

          {user ? (
            <>
              <div className="flex items-center gap-2 border-r border-slate-200 pr-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-800">
                  {user.name.charAt(0).toUpperCase()}
                </span>

                <div className="leading-tight">
                  <p className="font-semibold text-slate-800">
                    {user.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {user.role.toLowerCase()}
                  </p>
                </div>
              </div>

              <details className="notification-menu relative">
                <summary className="relative flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800">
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
                    <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                      {notificationCount > 99 ? "99+" : notificationCount}
                    </span>
                  )}
                  <span className="sr-only">Notifications</span>
                </summary>

                <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="font-bold text-slate-900">Notifications</p>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {unreadNotifications.length > 0 ? (
                      unreadNotifications.map((item) => (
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
                            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-slate-700 hover:bg-slate-50"
                          >
                            <span>{item.label}</span>
                            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-teal-100 px-1.5 text-xs font-bold text-teal-800">
                              {item.unreadCount}
                            </span>
                          </button>
                        </form>
                      ))
                    ) : (
                      <p className="px-4 py-6 text-center text-sm text-slate-500">
                        You are all caught up.
                      </p>
                    )}
                  </div>
                </div>
              </details>

              <Link
                href="/dashboard"
                className="font-semibold text-teal-700"
              >
                Dashboard
              </Link>

              {user.role === "PARENT" && (
                <Link
                  href="/parent/children"
                  className="font-medium"
                >
                  My children
                </Link>
              )}

              {user.role === "TUTOR" && (
                <Link
                  href="/tutor/contracts"
                  className="font-medium"
                >
                  My contracts
                </Link>
              )}

              {user.role === "ADMIN" && (
                <Link
                  href="/admin/requests"
                  className="font-medium"
                >
                  Requests
                </Link>
              )}

              <form action={logout}>
                <button className="btn btn-secondary">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="font-medium">
                Sign in
              </Link>

              <Link
                href="/register/tutor"
                className="font-semibold text-teal-700"
              >
                Become a tutor
              </Link>

              <Link
                href="/register/parent"
                className="btn"
              >
                Find a tutor
              </Link>
            </>
          )}

        </nav>
      </div>
    </header>
  );
}
