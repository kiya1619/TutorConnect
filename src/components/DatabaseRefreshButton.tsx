"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export default function DatabaseRefreshButton() {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      disabled={isRefreshing}
      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-800 disabled:cursor-wait disabled:opacity-60"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6.5V3.75m0 2.75h-2.75M3.5 13.5v2.75m0-2.75h2.75M4.4 7.2a6.2 6.2 0 0 1 10.35-1.8L16.5 6.5M3.5 13.5l1.75 1.1a6.2 6.2 0 0 0 10.35-1.8" />
      </svg>
      {isRefreshing ? "Refreshing…" : "Refresh data"}
    </button>
  );
}
