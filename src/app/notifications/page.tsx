import Link from "next/link";
import { requireUser } from "@/lib/access";
import { markNotificationRead } from "@/actions/notifications";
import { getNotificationState } from "@/lib/notifications";

export default async function NotificationsPage() {
  const user = await requireUser();
  const { notifications } = await getNotificationState(
    user.id,
    user.role
  );

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <div className="mb-7">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
          Account activity
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Notifications
        </h1>

        <p className="mt-2 text-slate-500">
          Review all current updates for your account.
        </p>
      </div>

      <div className="card divide-y divide-slate-100 p-0">
        {notifications.length === 0 && (
          <p className="px-5 py-10 text-center text-slate-500">
            No notifications available.
          </p>
        )}

        {notifications.map((item) => (
          <div
            key={item.key}
            className="flex flex-wrap items-center justify-between gap-4 px-5 py-5"
          >
            <div>
              {item.profilePicture && (
                <img
                  src={`/api/tutor/profile-picture/${item.profilePicture}`}
                  alt="Tutor profile"
                  className="mb-3 h-16 w-16 rounded-xl object-cover"
                />
              )}

              <p className="font-semibold">
                {item.label}
              </p>

              {item.message && (
                <p className="mt-2 text-sm text-slate-600">
                  {item.message}
                </p>
              )}

              <p className="mt-1 text-sm text-slate-500">
                {item.unreadCount > 0
                  ? `${item.unreadCount} unread update${item.unreadCount === 1 ? "" : "s"}`
                  : "No unread updates"}
              </p>
            </div>

            <div className="flex items-center gap-3">
              {item.unreadCount > 0 && (
                <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-teal-100 px-2 text-sm font-bold text-teal-800">
                  {item.unreadCount}
                </span>
              )}

              <form action={markNotificationRead}>
                <input type="hidden" name="category" value={item.key} />
                <input type="hidden" name="count" value={item.count} />
                <input type="hidden" name="href" value={item.href} />
                {item.notificationId && (
                  <input
                    type="hidden"
                    name="notificationId"
                    value={item.notificationId}
                  />
                )}

                <button
                  type="submit"
                  className="btn btn-secondary"
                >
                  View
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>

      <Link
        href="/dashboard"
        className="mt-6 inline-block font-semibold text-teal-700"
      >
        ← Back to dashboard
      </Link>
    </div>
  );
}
