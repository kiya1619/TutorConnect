"use client";

import { useMemo, useState } from "react";
import { TUTOR_SUBJECTS } from "@/lib/subjects";

export default function SubjectDropdown() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return TUTOR_SUBJECTS.filter((subject) => subject.toLowerCase().includes(query));
  }, [search]);

  function toggle(subject: string) {
    setSelected((current) => current.includes(subject)
      ? current.filter((item) => item !== subject)
      : [...current, subject]);
  }

  return (
    <div className="relative">
      {selected.map((subject) => (
        <input key={subject} type="hidden" name="subjects" value={subject} />
      ))}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="mt-2 flex w-full items-center justify-between rounded-xl border border-slate-300 bg-white px-4 py-3 text-left text-sm font-medium text-slate-700 hover:border-teal-500"
      >
        <span>{selected.length ? `${selected.length} subject${selected.length === 1 ? "" : "s"} selected` : "Choose subjects"}</span>
        <span aria-hidden="true" className={`text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}>⌄</span>
      </button>

      {selected.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {selected.map((subject) => (
            <span key={subject} className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">{subject}</span>
          ))}
        </div>
      )}

      {open && (
        <div className="absolute z-30 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search subjects"
            aria-label="Search subjects"
            className="mb-2"
          />
          <div role="group" aria-label="Available subjects" className="space-y-1">
            {filtered.map((subject) => (
              <label key={subject} className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-teal-50">
                <input
                  type="checkbox"
                  value={subject}
                  checked={selected.includes(subject)}
                  onChange={() => toggle(subject)}
                  className="!m-0 !h-4 !w-4 shrink-0 !p-0 accent-teal-700"
                />
                {subject}
              </label>
            ))}
            {filtered.length === 0 && <p className="px-3 py-4 text-sm text-slate-500">No matching subjects.</p>}
          </div>
          <button type="button" onClick={() => setOpen(false)} className="mt-3 w-full rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200">Done</button>
        </div>
      )}
    </div>
  );
}
