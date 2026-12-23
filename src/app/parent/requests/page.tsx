import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import AssignedTutorModal from "@/components/AssignedTutorModal";

const statusStyles = {
  OPEN: "border-amber-200 bg-amber-50 text-amber-800",
  ASSIGNED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  CLOSED: "border-slate-200 bg-slate-100 text-slate-700",
} as const;

const statusLabels = {
  OPEN: "Waiting for a tutor",
  ASSIGNED: "Tutor assigned",
  CLOSED: "Closed",
} as const;

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  const user = await requireRole("PARENT");
  const params = await searchParams;
  const requests = await db.tutorRequest.findMany({
    where: { parentId: user.id, child: { parentId: user.id } },
    include: {
      child: { select: { name: true, grade: true } },
      contract: {
        include: {
          tutor: {
            include: {
              user: { select: { name: true, email: true, phone: true } },
              education: { select: { degree: true, institution: true, year: true }, orderBy: { year: "desc" } },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const currency = process.env.DEFAULT_CURRENCY || "USD";
  const effectiveStatus = (request: (typeof requests)[number]) => {
    if (request.contract) return request.contract.status === "ACTIVE" ? "ASSIGNED" : "CLOSED";
    return request.status;
  };
  const openCount = requests.filter((request) => effectiveStatus(request) === "OPEN").length;
  const assignedCount = requests.filter((request) => effectiveStatus(request) === "ASSIGNED").length;
  const closedCount = requests.filter((request) => effectiveStatus(request) === "CLOSED").length;
  const showingClosed = params.status === "closed";
  const displayedRequests = requests.filter((request) => showingClosed ? effectiveStatus(request) === "CLOSED" : effectiveStatus(request) !== "CLOSED");
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(displayedRequests.length / pageSize));
  const requestedPage = Number.parseInt(params.page || "1", 10);
  const currentPage = Number.isFinite(requestedPage) ? Math.min(Math.max(requestedPage, 1), pageCount) : 1;
  const visibleRequests = displayedRequests.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 px-6 py-8 text-white shadow-xl sm:px-9 sm:py-10">
        <div aria-hidden="true" className="absolute -right-12 -top-24 h-64 w-64 rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute -bottom-32 right-1/4 h-56 w-56 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-teal-200">Your tutoring journey</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">My tutor requests</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">Track your requests and see when a tutor has been matched with your child.</p>
          </div>
          <Link href="/parent/requests/new" className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-teal-300"><span aria-hidden="true" className="text-lg leading-none">+</span> Request a tutor</Link>
        </div>
      </section>

      <section aria-label="Request status summary" className="mt-5 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Waiting for a tutor", value: openCount, tone: "text-amber-700", dot: "bg-amber-400" },
          { label: "Tutor assigned", value: assignedCount, tone: "text-emerald-700", dot: "bg-emerald-500" },
          { label: "Closed requests", value: closedCount, tone: "text-slate-700", dot: "bg-slate-400" },
        ].map((item) => <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${item.dot}`} /><span className="min-w-0 flex-1 text-sm font-medium text-slate-600">{item.label}</span><span className={`text-xl font-bold ${item.tone}`}>{item.value}</span></div>)}
      </section>

      <div className="mb-4 mt-9 flex flex-wrap items-end justify-between gap-4">
        <div><h2 className="text-xl font-bold text-slate-950">{showingClosed ? "Closed requests" : "Active requests"}</h2><p className="mt-1 text-sm text-slate-500">{displayedRequests.length} {displayedRequests.length === 1 ? "request" : "requests"}, newest first</p></div>
        <nav aria-label="Filter requests" className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <Link href="/parent/requests" aria-current={!showingClosed ? "page" : undefined} className={`rounded-lg px-3 py-2 text-sm font-semibold ${!showingClosed ? "bg-teal-700 text-white" : "text-slate-600 hover:bg-slate-50"}`}>Active <span className="ml-1 text-xs opacity-75">{openCount + assignedCount}</span></Link>
          <Link href="/parent/requests?status=closed" aria-current={showingClosed ? "page" : undefined} className={`rounded-lg px-3 py-2 text-sm font-semibold ${showingClosed ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-50"}`}>Closed <span className="ml-1 text-xs opacity-75">{closedCount}</span></Link>
        </nav>
      </div>

      {displayedRequests.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
          <span aria-hidden="true" className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-700">✦</span>
          <h2 className="mt-4 text-lg font-bold text-slate-900">{showingClosed ? "No closed requests" : requests.length ? "No active requests" : "Your first tutor request starts here"}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{showingClosed ? "Closed requests will appear here when a request is completed." : requests.length ? "Your active requests will appear here. Past requests are available in the Closed tab." : "Tell us what your child needs help with, and we’ll help connect your family with a tutor."}</p>
          {!showingClosed && requests.length === 0 && <Link href="/parent/requests/new" className="mt-5 inline-flex rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-md shadow-teal-900/15 hover:bg-teal-800">Create a request</Link>}
        </section>
      ) : (
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr><th scope="col" className="px-5 py-4">Subject and child</th><th scope="col" className="px-4 py-4">Status</th><th scope="col" className="px-4 py-4">Assigned tutor</th><th scope="col" className="px-4 py-4">Format</th><th scope="col" className="px-4 py-4">Hourly budget</th><th scope="col" className="px-4 py-4">Preferred schedule</th><th scope="col" className="px-4 py-4">Submitted</th><th scope="col" className="px-5 py-4">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRequests.map((request) => <tr key={request.id} className="align-top transition hover:bg-teal-50/30">
                  <td className="px-5 py-4"><p className="font-bold text-slate-900">{request.subject}</p><p className="mt-1 text-sm text-slate-500">{request.child.name} <span aria-hidden="true">·</span> {request.child.grade}</p></td>
                  <td className="px-4 py-4"><span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold ${statusStyles[effectiveStatus(request)]}`}><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />{statusLabels[effectiveStatus(request)]}</span></td>
                  <td className="px-4 py-4 text-sm font-semibold text-slate-700">{request.contract ? request.contract.tutor.user.name : <span className="font-normal text-slate-400">Not assigned</span>}</td>
                  <td className="px-4 py-4 text-sm font-medium text-slate-700">{request.mode === "HOME" ? "At home" : "Online"}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-slate-800">{currency} {request.budget.toFixed(2)}<span className="font-normal text-slate-500"> / hr</span></td>
                  <td className="max-w-56 px-4 py-4 text-sm text-slate-600"><p className="line-clamp-3 whitespace-pre-wrap">{request.schedule}</p></td>
                  <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">{request.createdAt.toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })}</td>
                  <td className="px-5 py-4">{request.contract ? <AssignedTutorModal tutor={{ name: request.contract.tutor.user.name, email: request.contract.tutor.user.email, phone: request.contract.tutor.user.phone, bio: request.contract.tutor.bio, area: request.contract.tutor.area, subjects: request.contract.tutor.subjects, profilePicture: request.contract.tutor.profilePicture, hourlyRate: request.contract.hourlyRate.toFixed(2), education: request.contract.tutor.education }} subject={request.subject} childName={request.child.name} schedule={request.schedule} mode={request.mode} currency={currency} /> : <span className="text-sm text-slate-400">—</span>}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
            <p className="text-sm text-slate-500">Showing <span className="font-semibold text-slate-700">{(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, displayedRequests.length)}</span> of <span className="font-semibold text-slate-700">{displayedRequests.length}</span></p>
            {pageCount > 1 && <nav aria-label="Request pages" className="flex items-center gap-1.5">
              <Link aria-disabled={currentPage === 1} href={`/parent/requests?${showingClosed ? "status=closed&" : ""}page=${Math.max(1, currentPage - 1)}`} className={`rounded-lg border px-3 py-2 text-sm font-semibold ${currentPage === 1 ? "pointer-events-none border-slate-100 text-slate-300" : "border-slate-200 text-slate-600 hover:border-teal-300 hover:text-teal-800"}`}>Previous</Link>
              {Array.from({ length: pageCount }, (_, index) => index + 1).map((page) => <Link key={page} aria-current={currentPage === page ? "page" : undefined} href={`/parent/requests?${showingClosed ? "status=closed&" : ""}page=${page}`} className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-bold ${currentPage === page ? "border-teal-700 bg-teal-700 text-white" : "border-slate-200 text-slate-600 hover:border-teal-300 hover:text-teal-800"}`}>{page}</Link>)}
              <Link aria-disabled={currentPage === pageCount} href={`/parent/requests?${showingClosed ? "status=closed&" : ""}page=${Math.min(pageCount, currentPage + 1)}`} className={`rounded-lg border px-3 py-2 text-sm font-semibold ${currentPage === pageCount ? "pointer-events-none border-slate-100 text-slate-300" : "border-slate-200 text-slate-600 hover:border-teal-300 hover:text-teal-800"}`}>Next</Link>
            </nav>}
          </div>
        </section>
      )}
    </div>
  );
}
