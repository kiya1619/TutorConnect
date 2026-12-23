"use client";

export default function SidebarToggle() {
  return (
    <button
      type="button"
      aria-label="Toggle sidebar"
      onClick={() => window.dispatchEvent(new Event("tutorconnect:toggle-sidebar"))}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-teal-800"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    </button>
  );
}
