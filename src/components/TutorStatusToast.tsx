"use client";

import { useEffect, useState } from "react";

export default function TutorStatusToast({
  status,
  reason,
  statusKey,
}: {
  status: "PENDING" | "APPROVED" | "REJECTED";
  reason?: string | null;
  statusKey: string;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const storageKey = `tutor-status-read:${statusKey}`;
    if (window.localStorage.getItem(storageKey) !== "1") {
      setVisible(true);
    }
  }, [statusKey]);

  function closeToast() {
    window.localStorage.setItem(
      `tutor-status-read:${statusKey}`,
      "1"
    );
    setVisible(false);
  }

  if (!visible) return null;

  const isApproved = status === "APPROVED";
  const isPending = status === "PENDING";

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`fixed left-1/2 top-20 z-[100] flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-start gap-3 rounded-lg border px-4 py-3 shadow-xl ${
        isApproved
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : isPending
            ? "border-amber-200 bg-amber-50 text-amber-900"
            : "border-red-200 bg-red-50 text-red-900"
      }`}
    >
      <span
        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
          isApproved
            ? "bg-emerald-600"
            : isPending
              ? "bg-amber-600"
              : "bg-red-600"
        }`}
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">
          {isApproved
            ? "Your application has been approved!"
            : isPending
              ? "Application under review"
              : "Application rejected"}
        </p>
        <p className="mt-1 text-sm leading-6">
          {isApproved
            ? "You are eligible for future tutoring assignments."
            : isPending
              ? "We have received your application and documents."
              : reason || "Contact the administrator for assistance."}
        </p>
      </div>

      <button
        type="button"
        onClick={closeToast}
        aria-label="Close message"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xl leading-none hover:bg-black/5"
      >
        ×
      </button>
    </div>
  );
}
