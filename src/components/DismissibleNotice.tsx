"use client";

import { useState } from "react";

export default function DismissibleNotice({ message }: { message: string }) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  return (
    <div className="alert-error mb-5 flex items-start justify-between gap-3 text-sm" role="status">
      <p>{message}</p>
      <button
        type="button"
        onClick={() => {
          setVisible(false);
          const url = new URL(window.location.href);
          url.searchParams.delete("reason");
          window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
        }}
        aria-label="Dismiss session timeout message"
        className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg leading-none hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
      >
        ×
      </button>
    </div>
  );
}
