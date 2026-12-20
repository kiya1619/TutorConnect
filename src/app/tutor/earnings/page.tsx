import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { formatSessionDate } from "@/lib/session-dates";

export default async function TutorEarningsPage() {
  const tutor = await requireRole("TUTOR");

  const [summary, pending, logs] = await Promise.all([

    db.sessionLog.aggregate({
      where: {
        status: "APPROVED",

        contract: {
          tutorId: tutor.id,
        },
      },

      _sum: {
        hours: true,
        tutorAmount: true,
      },

      _count: {
        _all: true,
      },
    }),

    db.sessionLog.aggregate({
      where: {
        status: "SUBMITTED",

        contract: {
          tutorId: tutor.id,
        },
      },

      _sum: {
        hours: true,
      },
    }),

    db.sessionLog.findMany({
      where: {
        status: "APPROVED",

        contract: {
          tutorId: tutor.id,
        },
      },

      select: {
        id: true,
        date: true,
        hours: true,
        tutorAmount: true,

        payout: {
          select: {
            status: true,
          },
        },

        contract: {
          select: {
            request: {
              select: {
                subject: true,

                child: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },

      orderBy: {
        date: "desc",
      },
    }),

  ]);

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">

      <h1 className="text-3xl font-bold">
        My earnings
      </h1>

      <p className="mb-7 mt-2 text-slate-500">
        Earnings from approved sessions only.
      </p>

      <section className="hero mb-6 rounded-3xl p-8 text-white">

        <p className="text-teal-100">
          Total approved earnings
        </p>

        <h2 className="mt-4 break-words text-4xl font-bold">
          {currency}{" "}
          {summary._sum.tutorAmount?.toFixed(2) || "0.00"}
        </h2>

        <p className="mt-4 text-sm text-teal-100">
          This is earned income, not necessarily money
          already paid to you.
        </p>

      </section>

      <div className="mb-7 grid gap-5 md:grid-cols-3">

        <div className="card">
          <p className="text-sm text-slate-500">
            Approved hours
          </p>

          <p className="mt-3 text-3xl font-bold">
            {summary._sum.hours?.toFixed(2) || "0.00"}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Approved sessions
          </p>

          <p className="mt-3 text-3xl font-bold">
            {summary._count._all}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Pending hours
          </p>

          <p className="mt-3 text-3xl font-bold text-amber-600">
            {pending._sum.hours?.toFixed(2) || "0.00"}
          </p>
        </div>

      </div>

      <section className="card">

        <h2 className="mb-6 text-xl font-bold">
          Earnings breakdown
        </h2>

        {logs.length === 0 ? (
          <p className="text-slate-500">
            Approved session earnings will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[650px] text-left text-sm">

              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4">Date</th>
                  <th className="p-4">Student</th>
                  <th className="p-4">Subject</th>
                  <th className="p-4">Hours</th>
                  <th className="p-4">Earnings</th>
                  <th className="p-4">Payout</th>
                </tr>
              </thead>

              <tbody>
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-slate-100"
                  >
                    <td className="p-4">
                      {formatSessionDate(log.date)}
                    </td>

                    <td className="p-4">
                      {log.contract.request.child.name}
                    </td>

                    <td className="p-4">
                      {log.contract.request.subject}
                    </td>

                    <td className="p-4">
                      {log.hours.toFixed(2)}
                    </td>

                    <td className="p-4 font-semibold text-teal-700">
                      {currency}{" "}
                      {log.tutorAmount?.toFixed(2)}
                    </td>

                    <td className="p-4">
                      {log.payout?.status === "PAID"
                        ? "Paid"
                        : log.payout
                          ? "Processing"
                          : "Not issued"}
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </section>
    </div>
  );
}
