"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

const successMessages: Record<string, string> = {
  "1": "Operation completed successfully.",
  success: "Operation completed successfully.",
  added: "Record added successfully.",
  saved: "Changes saved successfully.",
  sent: "Telegram reports sent successfully.",
  parent: "Parent Telegram chat saved successfully.",
  settings: "Report settings saved successfully.",
  "start-date": "Contract start date updated successfully.",
  terminated: "Contract terminated. The parent can now rate the tutor.",
  completed: "Contract completed successfully.",
  assigned: "Tutor assigned and contract created successfully.",
  "payout-created": "Tutor payout created successfully.",
  "payout-paid": "Payout marked as paid.",
  "payment-recorded": "Parent payment recorded successfully.",
  approved: "Tutor application approved.",
  rejected: "Tutor application rejected.",
  sessionApproved: "A submitted session was approved.",
  sessionDisputed: "A submitted session was disputed and needs correction.",
  sessionRejected: "A submitted session was rejected.",
  contractAssigned: "A new tutoring contract was assigned to you.",
  picture: "Your profile photo has been updated.",
  accountDisabled: "Tutor account disabled. Their history has been preserved.",
  accountEnabled: "Tutor account enabled. They can sign in again.",
};

const errorMessages: Record<string, string> = {
  invalid: "Check the submitted information and try again.",
  endDate: "The start date cannot be after the contract end date.",
  "end-date": "The start date cannot be after the contract end date.",
  "not-found": "The requested record was not found.",
  reason: "Provide a valid reason before rejecting.",
  reviewed: "This record was already reviewed or changed.",
  conflict: "Another change was processed. Refresh and try again.",
  unavailable: "This record is no longer available.",
  "no-sessions": "No approved unpaid sessions were found for this period.",
  config: "Telegram configuration is incomplete.",
  contract: "This contract is not available.",
  date: "The entered date is outside the allowed period.",
  hours: "The entered hours are not valid.",
  duplicate: "This record was already submitted.",
};

export default function SystemToast() {
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(search);
    const success = params.get("success");
    const error = params.get("error");

    if (error) {
      setMessage({
        type: "error",
        text: errorMessages[error] || "The action could not be completed.",
      });
    } else if (success) {
      setMessage({
        type: "success",
        text: successMessages[success] || "Operation completed successfully.",
      });
    } else {
      setMessage(null);
    }
  }, [search]);

  function closeToast() {
    const url = new URL(window.location.href);
    url.searchParams.delete("success");
    url.searchParams.delete("error");
    window.history.replaceState({}, "", url);
    setMessage(null);
  }

  if (!message) return null;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`fixed left-1/2 top-20 z-[100] flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-start gap-3 rounded-lg border px-4 py-3 shadow-xl ${
        message.type === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-red-200 bg-red-50 text-red-900"
      }`}
    >
      <span
        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
          message.type === "success" ? "bg-emerald-600" : "bg-red-600"
        }`}
        aria-hidden="true"
      />

      <p className="min-w-0 flex-1 text-sm font-semibold leading-6">
        {message.text}
      </p>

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
