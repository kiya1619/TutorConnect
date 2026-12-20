import Link from "next/link";
import { currentUser } from "@/lib/access";

export default async function TutorNavigation() {
  const user = await currentUser();
  const links = [
    ["Overview", "/tutor"],
    ["My contracts", "/tutor/contracts"],
    ["My logs", "/tutor/logs"],
    ["Earnings", "/tutor/earnings"],
  ];

  return (
    <nav className="space-y-4">
      {user && (
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 font-bold text-teal-800">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="font-semibold text-slate-800">{user.name}</p>
            <p className="text-xs uppercase tracking-wide text-slate-500">Tutor</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
      {links.map(([label, url]) => (
        <Link
          key={url}
          href={url}
          className="btn btn-secondary"
        >
          {label}
        </Link>
      ))}

      <Link
        href="/tutor/log"
        className="btn"
      >
        + Log a session
      </Link>
      </div>

    </nav>
  );
}
