"use client";

import { useMemo, useState } from "react";

type ParentRow = {
  id: string;
  name: string;
  phone: string;
  email: string;
  accountStatus: "ACTIVE" | "SUSPENDED";
  createdAt: string;
  city: string;
  address: string;
  latitude: string | null;
  longitude: string | null;
  children: {
    id: string;
    name: string;
    age: number;
    grade: string;
    school: string;
    notes: string | null;
  }[];
  requestCount: number;
  contractCount: number;
};

export default function AdminParentsTable({ parents }: { parents: ParentRow[] }) {
  const [query, setQuery] = useState("");
  const [accountFilter, setAccountFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return parents.filter((parent) => {
      const matchesStatus = !accountFilter || parent.accountStatus === accountFilter;
      const matchesSearch = !search || [
        parent.name,
        parent.phone,
        parent.email,
        parent.city,
        parent.address,
        parent.accountStatus,
        ...parent.children.map((child) => child.name),
      ].some((value) => value.toLowerCase().includes(search));
      return matchesStatus && matchesSearch;
    });
  }, [accountFilter, parents, query]);
  const selected = parents.find((parent) => parent.id === selectedId);
  const activeCount = parents.filter((parent) => parent.accountStatus === "ACTIVE").length;
  const suspendedCount = parents.length - activeCount;

  return (
    <div className="mt-7 space-y-5">
      <section className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Active accounts</p><p className="mt-1 text-2xl font-bold text-slate-950">{activeCount}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-600">Suspended accounts</p><p className="mt-1 text-2xl font-bold text-slate-950">{suspendedCount}</p></div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-64 flex-1">Search parents<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, email, phone, city or child" /></label>
          <button type="button" onClick={() => setShowFilters((value) => !value)} aria-expanded={showFilters} className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${showFilters ? "border-teal-600 bg-teal-50 text-teal-800" : "border-slate-300 bg-white text-slate-700 hover:border-teal-500"}`}><svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 5h14M5.5 10h9M8 15h4" strokeLinecap="round" /></svg>Filters{accountFilter && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-700 px-1.5 text-[10px] text-white">1</span>}</button>
          {(query || accountFilter) && <button type="button" onClick={() => { setQuery(""); setAccountFilter(""); }} className="h-11 rounded-xl px-3 text-sm font-semibold text-slate-500 hover:bg-slate-100">Clear</button>}
        </div>
        {showFilters && <div className="mt-4 border-t border-slate-100 pt-4"><label className="max-w-sm">Account status<select value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)}><option value="">All accounts</option><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option></select></label></div>}
      </section>

      <p className="px-1 text-sm text-slate-500"><span className="font-semibold text-slate-800">{filtered.length}</span> {filtered.length === 1 ? "parent" : "parents"}</p>
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-slate-500">No parents match these search and filter settings.</div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="max-h-[calc(100vh-22rem)] overflow-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-4">Parent</th><th className="px-5 py-4">Location</th><th className="px-5 py-4">Children</th><th className="px-5 py-4">Requests</th><th className="px-5 py-4">Contracts</th><th className="px-5 py-4">Registered</th><th className="px-5 py-4 text-right">Details</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{filtered.map((parent) => <tr key={parent.id} className="transition hover:bg-teal-50/40">
                <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-100 to-cyan-50 font-bold text-teal-800">{parent.name.trim().charAt(0).toUpperCase()}</span><div><p className="font-bold text-slate-900">{parent.name}</p><p className="mt-1 text-xs text-slate-500">{parent.email}</p>{parent.accountStatus === "SUSPENDED" && <span className="mt-1 inline-block text-[10px] font-bold uppercase text-red-700">Suspended</span>}</div></div></td>
                <td className="px-5 py-4"><p className="font-semibold text-slate-800">{parent.city}</p><p className="mt-1 max-w-48 truncate text-xs text-slate-500" title={parent.address}>{parent.address}</p></td>
                <td className="px-5 py-4 font-semibold text-slate-800">{parent.children.length}</td><td className="px-5 py-4 font-semibold text-slate-800">{parent.requestCount}</td><td className="px-5 py-4 font-semibold text-slate-800">{parent.contractCount}</td><td className="whitespace-nowrap px-5 py-4 text-slate-600">{parent.createdAt}</td>
                <td className="px-5 py-4 text-right"><button type="button" onClick={() => setSelectedId(parent.id)} className="rounded-lg px-3 py-2 font-semibold text-teal-800 hover:bg-teal-100">View more</button></td>
              </tr>)}</tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby={`parent-${selected.id}`} className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5"><div className="flex items-center gap-4"><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-100 to-cyan-50 text-xl font-bold text-teal-800">{selected.name.trim().charAt(0).toUpperCase()}</span><div><p className="text-xs font-bold uppercase tracking-[.16em] text-teal-700">Parent account</p><h2 id={`parent-${selected.id}`} className="mt-1 text-2xl font-bold text-slate-950">{selected.name}</h2><p className="mt-1 text-sm text-slate-500">Joined {selected.createdAt}</p></div></div><div className="flex items-center gap-3"><span className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase ${selected.accountStatus === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>{selected.accountStatus}</span><button type="button" onClick={() => setSelectedId("")} className="btn btn-secondary">Close</button></div></div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2"><section className="rounded-2xl bg-slate-50 p-5"><h3 className="font-bold text-slate-900">Contact details</h3><dl className="mt-4 space-y-4"><div><dt className="text-xs font-semibold text-slate-500">Email</dt><dd className="mt-1 break-all font-semibold"><a href={`mailto:${selected.email}`} className="text-teal-800 hover:underline">{selected.email}</a></dd></div><div><dt className="text-xs font-semibold text-slate-500">Phone</dt><dd className="mt-1 font-semibold"><a href={`tel:${selected.phone}`} className="text-teal-800 hover:underline">{selected.phone}</a></dd></div></dl></section><section className="rounded-2xl bg-slate-50 p-5"><h3 className="font-bold text-slate-900">Home location</h3><p className="mt-3 font-semibold text-slate-900">{selected.city}</p><p className="mt-1 text-sm leading-6 text-slate-600">{selected.address}</p><p className="mt-3 text-xs font-semibold text-slate-500">GPS coordinates</p><p className="mt-1 text-sm text-slate-700">{selected.latitude && selected.longitude ? `${selected.latitude}, ${selected.longitude}` : "Not provided"}</p></section></div>

            <section className="mt-5"><div className="flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-teal-700">Family profile</p><h3 className="mt-1 text-xl font-bold text-slate-950">Children</h3></div><span className="text-sm text-slate-500">{selected.children.length} listed</span></div>
              {selected.children.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{selected.children.map((child) => <article key={child.id} className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-3"><h4 className="font-bold text-slate-900">{child.name}</h4><span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">Age {child.age}</span></div><p className="mt-2 text-sm text-slate-600">Grade {child.grade}</p><p className="mt-1 text-sm text-slate-500">{child.school}</p>{child.notes && <p className="mt-3 whitespace-pre-wrap border-t border-slate-100 pt-3 text-sm leading-5 text-slate-600">{child.notes}</p>}</article>)}</div> : <p className="mt-4 rounded-2xl bg-slate-50 p-5 text-sm text-slate-500">No children have been added.</p>}
            </section>

            <section className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-blue-100 bg-blue-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-blue-800">Tutor requests</p><p className="mt-1 text-2xl font-bold text-slate-950">{selected.requestCount}</p></div><div className="rounded-2xl border border-purple-100 bg-purple-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-purple-800">Contracts</p><p className="mt-1 text-2xl font-bold text-slate-950">{selected.contractCount}</p></div></section>
          </section>
        </div>
      )}
    </div>
  );
}
