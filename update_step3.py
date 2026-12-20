from pathlib import Path
from datetime import datetime
import textwrap
import shutil
import json

ROOT = Path(__file__).resolve().parent

required_files = [
    "package.json",
    "prisma/schema.prisma",
    "src/lib/db.ts",
    "src/lib/access.ts",
    "src/components/Header.tsx",
    "src/components/AdminNavigation.tsx",
    "src/components/ParentNavigation.tsx",
    "src/app/tutor/contracts/page.tsx",
    "src/app/admin/contracts/page.tsx",
]

for filename in required_files:
    if not (ROOT / filename).exists():
        raise SystemExit(
            f"Missing required file: {filename}\n"
            "Install Step 2 before running this update."
        )

package = json.loads(
    (ROOT / "package.json").read_text(encoding="utf-8")
)

if package.get("name") != "tutorconnect":
    raise SystemExit("Invalid TutorConnect project.")

schema = (ROOT / "prisma/schema.prisma").read_text(
    encoding="utf-8"
)

for item in [
    "model SessionLog",
    "model Contract",
    "model AuditLog",
    "rateSnapshot",
    "commissionSnapshot",
    "billedAmount",
    "tutorAmount",
    "adminAmount",
    "REJECTED",
]:
    if item not in schema:
        raise SystemExit(
            f"Required Prisma schema field missing: {item}"
        )

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

BACKUP = ROOT.parent / (
    "TutorConnect_step3_backup_" + timestamp
)

BACKUP.mkdir(exist_ok=False)

files = {}


def write(filename, content):
    files[filename] = textwrap.dedent(
        content
    ).lstrip("\n")


print("=" * 60)
print("   TUTORCONNECT - STEP 3: SESSION MANAGEMENT")
print("=" * 60)
print("Project:", ROOT)
print("Backup:", BACKUP)
print()


# ============================================================
# 1. SHARED DATE UTILITIES
# ============================================================

write("src/lib/session-dates.ts", r'''
import { z } from "zod";

export function platformToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIMEZONE || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find((item) => item.type === type)?.value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function formatSessionDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function sessionDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

export const sessionDateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = sessionDate(value);

    return (
      !Number.isNaN(date.getTime()) &&
      formatSessionDate(date) === value &&
      value >= "1900-01-01" &&
      value <= platformToday()
    );
  });
''')


# ============================================================
# 2. EXACT FINANCIAL CALCULATIONS
# ============================================================

write("src/lib/session-money.ts", r'''
import { Prisma } from "@prisma/client";

// All money is calculated with decimal arithmetic.
// Never use JavaScript floating-point numbers for money.

type Decimal = Prisma.Decimal;

export function calculateSessionMoney(
  hours: Decimal,
  hourlyRate: Decimal,
  commissionPercent: Decimal
) {
  if (
    !hours.isFinite() ||
    !hourlyRate.isFinite() ||
    !commissionPercent.isFinite() ||
    hours.lte(0) ||
    hours.gt(24) ||
    hourlyRate.lte(0) ||
    commissionPercent.lt(0) ||
    commissionPercent.gt(100)
  ) {
    throw new Error("Invalid financial values.");
  }

  const billedAmount = hours
    .mul(hourlyRate)
    .toDecimalPlaces(
      2,
      Prisma.Decimal.ROUND_HALF_UP
    );

  const adminAmount = billedAmount
    .mul(commissionPercent)
    .div(100)
    .toDecimalPlaces(
      2,
      Prisma.Decimal.ROUND_HALF_UP
    );

  // Subtraction ensures the two shares always add
  // up to exactly the billed amount.
  const tutorAmount = billedAmount.minus(adminAmount);

  return {
    billedAmount,
    adminAmount,
    tutorAmount,
    rateSnapshot: hourlyRate,
    commissionSnapshot: commissionPercent,
  };
}
''')


# ============================================================
# 3. TUTOR SESSION SUBMISSION
# ============================================================

write("src/actions/sessions.ts", r'''
"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  sessionDate,
  sessionDateSchema,
  formatSessionDate,
} from "@/lib/session-dates";

const sessionSchema = z.object({
  contractId: z.string().cuid(),

  submissionId: z.string().uuid(),

  date: sessionDateSchema,

  hours: z.string()
    .trim()
    .regex(/^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/)
    .refine((value) => {
      if (!/^\d+(?:\.\d{1,2})?$/.test(value)) {
        return false;
      }

      const hours = new Prisma.Decimal(value);

      return hours.gt(0) && hours.lte(24);
    }),

  lessonTaught: z.string()
    .trim()
    .min(1)
    .max(5000),

  extraNotes: z.string()
    .trim()
    .max(3000),
});

export async function submitSession(form: FormData) {
  const tutor = await requireRole("TUTOR");

  const parsed = sessionSchema.safeParse({
    contractId: form.get("contractId"),
    submissionId: form.get("submissionId"),
    date: form.get("date"),
    hours: form.get("hours"),
    lessonTaught: form.get("lessonTaught"),
    extraNotes: form.get("extraNotes") || "",
  });

  if (!parsed.success) {
    redirect("/tutor/log?error=invalid");
  }

  const data = parsed.data;

  let outcome = "invalid";

  try {
    outcome = await db.$transaction(
      async (tx) => {
        const contract = await tx.contract.findFirst({
          where: {
            id: data.contractId,
            tutorId: tutor.id,
            status: "ACTIVE",

            tutor: {
              status: "APPROVED",

              user: {
                status: "ACTIVE",
                role: "TUTOR",
              },
            },

            request: {
              status: "ASSIGNED",
            },
          },

          select: {
            id: true,
            startDate: true,
            endDate: true,
          },
        });

        if (!contract) {
          return "contract";
        }

        const start = formatSessionDate(
          contract.startDate
        );

        const end = contract.endDate
          ? formatSessionDate(contract.endDate)
          : null;

        if (
          data.date < start ||
          (end && data.date > end)
        ) {
          return "date";
        }

        const date = sessionDate(data.date);

        // Prevent an accidental duplicate form submission.
        const existing = await tx.sessionLog.findUnique({
          where: {
            id: data.submissionId,
          },

          select: {
            contractId: true,
          },
        });

        if (existing) {
          return "duplicate";
        }

        // Prevent a tutor from logging more than 24 hours
        // across all non-rejected sessions on one date.
        const daily = await tx.sessionLog.aggregate({
          where: {
            date,

            status: {
              not: "REJECTED",
            },

            contract: {
              tutorId: tutor.id,
            },
          },

          _sum: {
            hours: true,
          },
        });

        const hours = new Prisma.Decimal(data.hours);

        const total = (
          daily._sum.hours || new Prisma.Decimal(0)
        ).plus(hours);

        if (total.gt(24)) {
          return "hours";
        }

        await tx.sessionLog.create({
          data: {
            id: data.submissionId,
            contractId: contract.id,
            date,
            hours,
            lessonTaught: data.lessonTaught,
            extraNotes: data.extraNotes || null,
            status: "SUBMITTED",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: tutor.id,
            action: "SESSION_SUBMITTED",
            entityType: "SESSION_LOG",
            entityId: data.submissionId,

            details: {
              contractId: contract.id,
              date: data.date,
              hours: hours.toFixed(2),
            },
          },
        });

        return "success";
      },

      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );

  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (
        error.code === "P2002" ||
        error.code === "P2034"
      )
    ) {
      redirect("/tutor/log?error=conflict");
    }

    throw error;
  }

  if (outcome !== "success") {
    redirect(
      "/tutor/log?error=" +
      encodeURIComponent(outcome)
    );
  }

  revalidatePath("/tutor/logs");
  revalidatePath("/admin/sessions");

  redirect("/tutor/logs?success=1");
}
''')


# ============================================================
# 4. ADMIN SESSION REVIEW ACTIONS
# ============================================================

write("src/actions/session-review.ts", r'''
"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";
import { calculateSessionMoney } from "@/lib/session-money";

import {
  sessionDate,
  sessionDateSchema,
  formatSessionDate,
  platformToday,
} from "@/lib/session-dates";

import { Prisma } from "@prisma/client";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const logIdSchema = z.union([
  z.string().uuid(),
  z.string().cuid(),
]);

const reviewSchema = z.object({
  logId: logIdSchema,

  decision: z.enum([
    "APPROVE",
    "DISPUTE",
    "REJECT",
  ]),

  note: z.string()
    .trim()
    .max(2000),
});

function refreshSessions() {
  revalidatePath("/admin/sessions");
  revalidatePath("/tutor/logs");
  revalidatePath("/tutor/earnings");
  revalidatePath("/parent/sessions");
}

export async function reviewSession(form: FormData) {
  const admin = await requireRole("ADMIN");

  const parsed = reviewSchema.safeParse({
    logId: form.get("logId"),
    decision: form.get("decision"),
    note: form.get("note") || "",
  });

  if (!parsed.success) {
    redirect("/admin/sessions?error=invalid");
  }

  const data = parsed.data;

  if (
    data.decision !== "APPROVE" &&
    data.note.length < 3
  ) {
    redirect("/admin/sessions?error=reason");
  }

  if (
    data.decision === "APPROVE" &&
    form.get("confirmed") !== "yes"
  ) {
    redirect("/admin/sessions?error=confirmation");
  }

  let outcome = "invalid";

  try {
    outcome = await db.$transaction(
      async (tx) => {
        const log = await tx.sessionLog.findUnique({
          where: {
            id: data.logId,
          },

          include: {
            contract: {
              select: {
                id: true,
                hourlyRate: true,
                commissionPercent: true,
                startDate: true,
                endDate: true,
                status: true,
              },
            },
          },
        });

        if (!log || log.payoutId) {
          return "unavailable";
        }

        const requiredStatus =
          data.decision === "REJECT"
            ? "DISPUTED"
            : "SUBMITTED";

        if (log.status !== requiredStatus) {
          return "reviewed";
        }

        if (data.decision === "APPROVE") {
          const date = formatSessionDate(log.date);

          if (
            log.contract.status !== "ACTIVE" ||
            date > platformToday() ||
            date < formatSessionDate(
              log.contract.startDate
            ) ||
            (
              log.contract.endDate &&
              date > formatSessionDate(
                log.contract.endDate
              )
            )
          ) {
            return "date";
          }

          const money = calculateSessionMoney(
            log.hours,
            log.contract.hourlyRate,
            log.contract.commissionPercent
          );

          // Claim and approve this session only if it is
          // still submitted and has not entered a payout.
          const updated = await tx.sessionLog.updateMany({
            where: {
              id: log.id,
              status: "SUBMITTED",
              payoutId: null,
              approvedAt: null,
            },

            data: {
              status: "APPROVED",
              approvalNote: data.note || null,
              approvedAt: new Date(),

              // Financial snapshots must never be
              // recalculated from a changed contract.
              ...money,
            },
          });

          if (updated.count !== 1) {
            return "reviewed";
          }

          await tx.auditLog.create({
            data: {
              actorId: admin.id,
              action: "SESSION_APPROVED",
              entityType: "SESSION_LOG",
              entityId: log.id,

              details: {
                parentConfirmedByPhone: true,
                hours: log.hours.toFixed(2),

                rate:
                  money.rateSnapshot.toFixed(2),

                commission:
                  money.commissionSnapshot.toFixed(2),

                billed:
                  money.billedAmount.toFixed(2),

                tutor:
                  money.tutorAmount.toFixed(2),

                admin:
                  money.adminAmount.toFixed(2),

                note: data.note || null,
              },
            },
          });

          return "approved";
        }

        const nextStatus =
          data.decision === "DISPUTE"
            ? "DISPUTED"
            : "REJECTED";

        const updated = await tx.sessionLog.updateMany({
          where: {
            id: log.id,
            status: requiredStatus,
            payoutId: null,
            approvedAt: null,
          },

          data: {
            status: nextStatus,
            approvalNote: data.note,
          },
        });

        if (updated.count !== 1) {
          return "reviewed";
        }

        await tx.auditLog.create({
          data: {
            actorId: admin.id,
            action: `SESSION_${nextStatus}`,
            entityType: "SESSION_LOG",
            entityId: log.id,

            details: {
              previousStatus: requiredStatus,
              note: data.note,
            },
          },
        });

        return nextStatus.toLowerCase();
      },

      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );

  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      redirect("/admin/sessions?error=conflict");
    }

    throw error;
  }

  refreshSessions();

  if (
    !["approved", "disputed", "rejected"]
      .includes(outcome)
  ) {
    redirect(
      `/admin/sessions?error=${encodeURIComponent(outcome)}`
    );
  }

  redirect(`/admin/sessions?success=${outcome}`);
}


const correctionSchema = z.object({
  logId: logIdSchema,

  date: sessionDateSchema,

  hours: z.string()
    .trim()
    .regex(/^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/)
    .refine((value) => {
      if (!/^\d+(?:\.\d{1,2})?$/.test(value)) {
        return false;
      }

      const hours = new Prisma.Decimal(value);

      return hours.gt(0) && hours.lte(24);
    }),

  lessonTaught: z.string()
    .trim()
    .min(1)
    .max(5000),

  note: z.string()
    .trim()
    .min(3)
    .max(2000),
});


export async function correctSession(form: FormData) {
  const admin = await requireRole("ADMIN");

  const parsed = correctionSchema.safeParse({
    logId: form.get("logId"),
    date: form.get("date"),
    hours: form.get("hours"),
    lessonTaught: form.get("lessonTaught"),
    note: form.get("note"),
  });

  if (!parsed.success) {
    redirect(
      "/admin/sessions?status=DISPUTED&error=invalid"
    );
  }

  const data = parsed.data;

  let outcome = "invalid";

  try {
    outcome = await db.$transaction(
      async (tx) => {
        const log = await tx.sessionLog.findFirst({
          where: {
            id: data.logId,
            status: "DISPUTED",
            payoutId: null,
            approvedAt: null,
          },

          include: {
            contract: {
              select: {
                tutorId: true,
                startDate: true,
                endDate: true,
                status: true,
              },
            },
          },
        });

        if (
          !log ||
          log.contract.status !== "ACTIVE"
        ) {
          return "unavailable";
        }

        if (
          data.date < formatSessionDate(
            log.contract.startDate
          ) ||
          (
            log.contract.endDate &&
            data.date > formatSessionDate(
              log.contract.endDate
            )
          )
        ) {
          return "date";
        }

        const date = sessionDate(data.date);

        const hours = new Prisma.Decimal(
          data.hours
        );

        const otherLogs = await tx.sessionLog.aggregate({
          where: {
            id: {
              not: log.id,
            },

            date,

            status: {
              not: "REJECTED",
            },

            contract: {
              tutorId: log.contract.tutorId,
            },
          },

          _sum: {
            hours: true,
          },
        });

        const total = (
          otherLogs._sum.hours ||
          new Prisma.Decimal(0)
        ).plus(hours);

        if (total.gt(24)) {
          return "hours";
        }

        const result = await tx.sessionLog.updateMany({
          where: {
            id: log.id,
            status: "DISPUTED",
            payoutId: null,
            approvedAt: null,
          },

          data: {
            date,
            hours,
            lessonTaught: data.lessonTaught,
            approvalNote: data.note,
            status: "SUBMITTED",
          },
        });

        if (result.count !== 1) {
          return "reviewed";
        }

        await tx.auditLog.create({
          data: {
            actorId: admin.id,
            action: "SESSION_CORRECTED",
            entityType: "SESSION_LOG",
            entityId: log.id,

            details: {
              previousDate:
                formatSessionDate(log.date),

              correctedDate: data.date,

              previousHours:
                log.hours.toFixed(2),

              correctedHours:
                hours.toFixed(2),

              lessonChanged:
                log.lessonTaught !== data.lessonTaught,

              reason: data.note,
            },
          },
        });

        return "corrected";
      },

      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
      }
    );

  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      redirect("/admin/sessions?error=conflict");
    }

    throw error;
  }

  refreshSessions();

  if (outcome !== "corrected") {
    redirect(
      `/admin/sessions?status=DISPUTED&error=${encodeURIComponent(outcome)}`
    );
  }

  redirect("/admin/sessions?success=corrected");
}
''')


# ============================================================
# 5. SESSION STATUS BADGE
# ============================================================

write("src/components/SessionBadge.tsx", r'''
import type { SessionStatus } from "@prisma/client";

export default function SessionBadge({
  status,
}: {
  status: SessionStatus;
}) {
  const styles = {
    SUBMITTED: "bg-blue-100 text-blue-800",
    APPROVED: "bg-emerald-100 text-emerald-800",
    DISPUTED: "bg-amber-100 text-amber-800",
    REJECTED: "bg-red-100 text-red-800",
  };

  return (
    <span className={`badge ${styles[status]}`}>
      {status}
    </span>
  );
}
''')


# ============================================================
# 6. TUTOR NAVIGATION
# ============================================================

write("src/components/TutorNavigation.tsx", r'''
import Link from "next/link";

export default function TutorNavigation() {
  const links = [
    ["Overview", "/tutor"],
    ["My contracts", "/tutor/contracts"],
    ["My logs", "/tutor/logs"],
    ["Earnings", "/tutor/earnings"],
  ];

  return (
    <nav className="flex flex-wrap gap-3">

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

    </nav>
  );
}
''')


write("src/app/tutor/layout.tsx", r'''
import { requireRole } from "@/lib/access";
import TutorNavigation from "@/components/TutorNavigation";

export default async function TutorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole("TUTOR");

  return (
    <>
      <div className="mx-auto max-w-6xl px-5 pt-8">
        <TutorNavigation />
      </div>

      {children}
    </>
  );
}
''')


# ============================================================
# 7. UPDATED ADMIN NAVIGATION
# ============================================================

write("src/components/AdminNavigation.tsx", r'''
import Link from "next/link";

export default function AdminNavigation() {
  const links = [
    ["Tutors", "/admin"],
    ["Parents", "/admin/parents"],
    ["Tutor requests", "/admin/requests"],
    ["Contracts", "/admin/contracts"],
    ["Session reviews", "/admin/sessions"],
  ];

  return (
    <nav className="flex flex-wrap gap-3">
      {links.map(([label, url]) => (
        <Link
          key={url}
          href={url}
          className="btn btn-secondary"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
''')


# ============================================================
# 8. UPDATED PARENT NAVIGATION
# ============================================================

write("src/components/ParentNavigation.tsx", r'''
import Link from "next/link";

export default function ParentNavigation() {
  const links = [
    ["Dashboard", "/parent"],
    ["My children", "/parent/children"],
    ["My requests", "/parent/requests"],
    ["My tutors", "/parent/tutors"],
    ["Session history", "/parent/sessions"],
  ];

  return (
    <nav className="mb-7 flex flex-wrap gap-3">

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
        href="/parent/requests/new"
        className="btn"
      >
        + Request a tutor
      </Link>

    </nav>
  );
}
''')


# ============================================================
# 9. TUTOR LOG SESSION FORM
# ============================================================

write("src/components/SessionForm.tsx", r'''
"use client";

import { useState } from "react";
import { submitSession } from "@/actions/sessions";
import SubmitButton from "@/components/SubmitButton";

type ContractOption = {
  id: string;
  student: string;
  subject: string;
  startDate: string;
  endDate: string | null;
  schedule: string;
};

export default function SessionForm({
  contracts,
  today,
  submissionId,
}: {
  contracts: ContractOption[];
  today: string;
  submissionId: string;
}) {
  const [contractId, setContractId] = useState("");

  const selected = contracts.find(
    (contract) => contract.id === contractId
  );

  const maxDate =
    selected?.endDate && selected.endDate < today
      ? selected.endDate
      : today;

  return (
    <form
      action={submitSession}
      className="card space-y-6"
    >

      <input
        type="hidden"
        name="submissionId"
        value={submissionId}
      />

      <label>
        Select student and contract

        <select
          name="contractId"
          value={contractId}
          onChange={(event) =>
            setContractId(event.target.value)
          }
          required
        >
          <option value="" disabled>
            Choose a student
          </option>

          {contracts.map((contract) => (
            <option
              key={contract.id}
              value={contract.id}
            >
              {contract.student} — {contract.subject}
            </option>
          ))}
        </select>
      </label>

      {selected && (
        <div className="rounded-xl bg-teal-50 p-5 text-sm text-teal-900">

          <p className="font-semibold">
            {selected.subject}
          </p>

          <p className="mt-2">
            Contract start: {selected.startDate}
          </p>

          <p className="mt-2 whitespace-pre-wrap">
            Schedule: {selected.schedule}
          </p>

        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">

        <label>
          Session date

          <input
            key={contractId}
            name="date"
            type="date"
            defaultValue={maxDate}
            min={selected?.startDate}
            max={maxDate}
            required
          />
        </label>

        <label>
          Hours taught

          <input
            name="hours"
            type="number"
            min="0.01"
            max="24"
            step="0.01"
            placeholder="2.00"
            required
          />

          <span className="mt-2 block text-xs font-normal text-slate-500">
            Example: 1.5 hours means 1 hour and 30 minutes.
          </span>
        </label>

      </div>

      <label>
        Lesson taught *

        <textarea
          name="lessonTaught"
          rows={6}
          maxLength={5000}
          placeholder="Describe the topics taught, exercises completed and learning progress."
          required
        />
      </label>

      <label>
        Additional notes (optional)

        <textarea
          name="extraNotes"
          rows={4}
          maxLength={3000}
          placeholder="Optional notes for the administrator."
        />
      </label>

      <div className="rounded-xl bg-amber-50 p-5 text-sm leading-6 text-amber-900">
        This session will be submitted for administrator
        review. Earnings will be recorded only after approval.
      </div>

      <SubmitButton label="Submit session for approval" />

    </form>
  );
}
''')


# ============================================================
# 10. TUTOR NEW SESSION PAGE
# ============================================================

write("src/app/tutor/log/page.tsx", r'''
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";
import SessionForm from "@/components/SessionForm";

import {
  formatSessionDate,
  platformToday,
  sessionDate,
} from "@/lib/session-dates";

export default async function LogSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireRole("TUTOR");

  const params = await searchParams;

  const today = platformToday();

  const contracts = await db.contract.findMany({
    where: {
      tutorId: user.id,
      status: "ACTIVE",

      startDate: {
        lte: sessionDate(today),
      },

      tutor: {
        status: "APPROVED",
      },

      request: {
        status: "ASSIGNED",
      },
    },

    select: {
      id: true,
      startDate: true,
      endDate: true,

      request: {
        select: {
          subject: true,
          schedule: true,

          child: {
            select: {
              name: true,
            },
          },
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  const errors: Record<string, string> = {
    invalid:
      "Check the date, hours and lesson information.",
    contract:
      "This contract is not available.",
    date:
      "The teaching date must be within the contract period.",
    duplicate:
      "This form was already submitted. Check your logs.",
    conflict:
      "Another submission was processed. Check your logs before retrying.",
    hours:
      "Total hours for one date cannot exceed 24.",
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">

      <div className="mb-7">
        <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
          Daily teaching record
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Log a session
        </h1>

        <p className="mt-3 text-slate-500">
          Record the lesson you taught and the actual
          time spent with your student.
        </p>
      </div>

      {params.error && (
        <div className="alert-error mb-6">
          {errors[params.error] || "Submission failed."}
        </div>
      )}

      {contracts.length === 0 ? (
        <div className="card text-center">

          <h2 className="text-xl font-bold">
            No eligible active contracts
          </h2>

          <p className="mt-3 text-slate-500">
            You need an approved tutor account and an
            active contract that has already started.
          </p>

          <Link
            href="/tutor/contracts"
            className="btn mt-5"
          >
            View contracts
          </Link>

        </div>
      ) : (
        <SessionForm
          today={today}
          submissionId={randomUUID()}

          contracts={contracts.map((contract) => ({
            id: contract.id,

            student:
              contract.request.child.name,

            subject:
              contract.request.subject,

            schedule:
              contract.request.schedule,

            startDate:
              formatSessionDate(contract.startDate),

            endDate: contract.endDate
              ? formatSessionDate(contract.endDate)
              : null,
          }))}
        />
      )}

    </div>
  );
}
''')


# ============================================================
# 11. TUTOR SESSION HISTORY
# ============================================================

write("src/app/tutor/logs/page.tsx", r'''
import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import SessionBadge from "@/components/SessionBadge";
import { formatSessionDate } from "@/lib/session-dates";
import type { SessionStatus } from "@prisma/client";

export default async function TutorLogsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    success?: string;
  }>;
}) {
  const tutor = await requireRole("TUTOR");

  const params = await searchParams;

  const statuses: SessionStatus[] = [
    "SUBMITTED",
    "APPROVED",
    "DISPUTED",
    "REJECTED",
  ];

  const selected = statuses.find(
    (status) => status === params.status
  );

  const logs = await db.sessionLog.findMany({
    where: {
      contract: {
        tutorId: tutor.id,
      },

      ...(selected ? { status: selected } : {}),
    },

    select: {
      id: true,
      date: true,
      hours: true,
      lessonTaught: true,
      extraNotes: true,
      approvalNote: true,
      status: true,
      tutorAmount: true,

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

    orderBy: [
      { date: "desc" },
      { createdAt: "desc" },
    ],
  });

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">

      <div className="mb-7">
        <h1 className="text-3xl font-bold">
          My session logs
        </h1>

        <p className="mt-2 text-slate-500">
          Track your lessons and approval status.
        </p>
      </div>

      {params.success && (
        <div className="alert-success mb-6">
          Session submitted successfully.
        </div>
      )}

      <nav className="mb-7 flex flex-wrap gap-2">

        <Link
          href="/tutor/logs"
          className={
            !selected ? "btn" : "btn btn-secondary"
          }
        >
          All
        </Link>

        {statuses.map((status) => (
          <Link
            key={status}
            href={`/tutor/logs?status=${status}`}
            className={
              selected === status
                ? "btn"
                : "btn btn-secondary"
            }
          >
            {status.charAt(0) +
              status.slice(1).toLowerCase()}
          </Link>
        ))}

      </nav>

      {logs.length === 0 && (
        <section className="card text-center">

          <h2 className="text-xl font-bold">
            No sessions found
          </h2>

          <Link
            href="/tutor/log"
            className="btn mt-5"
          >
            Log a session
          </Link>

        </section>
      )}

      <div className="space-y-5">

        {logs.map((log) => (
          <article key={log.id} className="card">

            <div className="flex flex-wrap items-start justify-between gap-4">

              <div>
                <h2 className="text-xl font-bold">
                  {log.contract.request.subject}
                </h2>

                <p className="mt-2 text-slate-500">
                  {log.contract.request.child.name}
                </p>
              </div>

              <SessionBadge status={log.status} />

            </div>

            <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-5 md:grid-cols-3">

              <div>
                <p className="text-sm text-slate-500">
                  Date
                </p>

                <p className="mt-1 font-semibold">
                  {formatSessionDate(log.date)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Hours
                </p>

                <p className="mt-1 font-semibold">
                  {log.hours.toFixed(2)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Approved earnings
                </p>

                <p className="mt-1 font-bold text-teal-700">
                  {log.status === "APPROVED" &&
                   log.tutorAmount !== null
                    ? `${currency} ${log.tutorAmount.toFixed(2)}`
                    : "—"}
                </p>
              </div>

            </div>

            <h3 className="mt-6 font-semibold">
              Lesson taught
            </h3>

            <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-600">
              {log.lessonTaught}
            </p>

            {log.extraNotes && (
              <div className="mt-4">
                <h3 className="font-semibold">
                  Additional notes
                </h3>

                <p className="mt-2 whitespace-pre-wrap text-slate-600">
                  {log.extraNotes}
                </p>
              </div>
            )}

            {log.approvalNote &&
              (
                log.status === "DISPUTED" ||
                log.status === "REJECTED"
              ) && (
                <div className="mt-5 rounded-xl bg-amber-50 p-5 text-amber-900">

                  <p className="font-semibold">
                    Administrator feedback
                  </p>

                  <p className="mt-2 whitespace-pre-wrap">
                    {log.approvalNote}
                  </p>

                </div>
            )}

          </article>
        ))}

      </div>
    </div>
  );
}
''')


# ============================================================
# 12. TUTOR EARNINGS
# ============================================================

write("src/app/tutor/earnings/page.tsx", r'''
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
''')


# ============================================================
# 13. ADMIN SESSION REVIEW COMPONENT
# ============================================================

write("src/components/SessionReviewForm.tsx", r'''
import {
  reviewSession,
  correctSession,
} from "@/actions/session-review";

import SubmitButton from "@/components/SubmitButton";

type ReviewProps = {
  logId: string;
  status: "SUBMITTED" | "DISPUTED";
  date: string;
  hours: string;
  lesson: string;
  minimumDate: string;
  maximumDate: string;
};

export default function SessionReviewForm({
  logId,
  status,
  date,
  hours,
  lesson,
  minimumDate,
  maximumDate,
}: ReviewProps) {

  if (status === "DISPUTED") {
    return (
      <div className="mt-7 border-t border-slate-200 pt-6">

        <h3 className="mb-5 text-lg font-bold">
          Correct disputed session
        </h3>

        <form
          action={correctSession}
          className="space-y-5"
        >
          <input
            type="hidden"
            name="logId"
            value={logId}
          />

          <div className="grid gap-5 md:grid-cols-2">

            <label>
              Corrected session date

              <input
                type="date"
                name="date"
                defaultValue={date}
                min={minimumDate}
                max={maximumDate}
                required
              />
            </label>

            <label>
              Corrected hours

              <input
                type="number"
                name="hours"
                defaultValue={hours}
                min="0.01"
                max="24"
                step="0.01"
                required
              />
            </label>

          </div>

          <label>
            Corrected lesson description

            <textarea
              name="lessonTaught"
              defaultValue={lesson}
              rows={5}
              maxLength={5000}
              required
            />
          </label>

          <label>
            Correction reason

            <textarea
              name="note"
              rows={3}
              minLength={3}
              maxLength={2000}
              placeholder="Explain what was corrected."
              required
            />
          </label>

          <SubmitButton label="Save correction and return to review" />

        </form>

        <details className="mt-7 rounded-xl border border-red-200 p-5">

          <summary className="cursor-pointer font-semibold text-red-700">
            Reject this session
          </summary>

          <form
            action={reviewSession}
            className="mt-5 space-y-4"
          >

            <input
              type="hidden"
              name="logId"
              value={logId}
            />

            <input
              type="hidden"
              name="decision"
              value="REJECT"
            />

            <label>
              Rejection reason

              <textarea
                name="note"
                rows={3}
                minLength={3}
                maxLength={2000}
                required
              />
            </label>

            <button
              type="submit"
              className="btn btn-danger"
            >
              Reject session
            </button>

          </form>
        </details>

      </div>
    );
  }

  return (
    <div className="mt-7 grid gap-5 border-t border-slate-200 pt-6 lg:grid-cols-2">

      <form
        action={reviewSession}
        className="space-y-5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5"
      >

        <input
          type="hidden"
          name="logId"
          value={logId}
        />

        <input
          type="hidden"
          name="decision"
          value="APPROVE"
        />

        <h3 className="text-lg font-bold text-emerald-800">
          Approve session
        </h3>

        <label>
          Approval note (optional)

          <textarea
            name="note"
            rows={3}
            placeholder="Confirmed by phone"
            maxLength={2000}
          />
        </label>

        <label className="flex items-start gap-3">

          <input
            type="checkbox"
            name="confirmed"
            value="yes"
            required
            style={{
              width: "18px",
              height: "18px",
              marginTop: "2px",
              flexShrink: 0,
            }}
          />

          <span className="text-sm font-medium">
            I have confirmed this session with
            the parent by phone.
          </span>

        </label>

        <SubmitButton label="Approve and record earnings" />

      </form>

      <form
        action={reviewSession}
        className="space-y-5 rounded-xl border border-amber-200 bg-amber-50/50 p-5"
      >

        <input
          type="hidden"
          name="logId"
          value={logId}
        />

        <input
          type="hidden"
          name="decision"
          value="DISPUTE"
        />

        <h3 className="text-lg font-bold text-amber-800">
          Dispute session
        </h3>

        <label>
          Reason for dispute

          <textarea
            name="note"
            rows={4}
            minLength={3}
            maxLength={2000}
            placeholder="Example: Parent confirmed only one hour."
            required
          />
        </label>

        <button
          type="submit"
          className="btn w-full"
          style={{
            background: "#b45309",
          }}
        >
          Mark as disputed
        </button>

      </form>

    </div>
  );
}
''')


# ============================================================
# 14. ADMIN SESSION MANAGEMENT PAGE
# ============================================================

write("src/app/admin/sessions/page.tsx", r'''
import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import type { SessionStatus } from "@prisma/client";

import SessionBadge from "@/components/SessionBadge";
import SessionReviewForm from "@/components/SessionReviewForm";

import {
  platformToday,
  formatSessionDate,
} from "@/lib/session-dates";

import {
  calculateSessionMoney,
} from "@/lib/session-money";

export default async function AdminSessionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    success?: string;
    error?: string;
  }>;
}) {
  await requireRole("ADMIN");

  const params = await searchParams;

  const statuses: SessionStatus[] = [
    "SUBMITTED",
    "APPROVED",
    "DISPUTED",
    "REJECTED",
  ];

  const selected =
    statuses.find(
      (status) => status === params.status
    ) || "SUBMITTED";

  const [logs, counts, summary] =
    await Promise.all([

      db.sessionLog.findMany({
        where: {
          status: selected,
        },

        include: {
          contract: {
            select: {
              hourlyRate: true,
              commissionPercent: true,
              startDate: true,
              endDate: true,

              tutor: {
                select: {
                  user: {
                    select: {
                      name: true,
                      phone: true,
                    },
                  },
                },
              },

              parent: {
                select: {
                  user: {
                    select: {
                      name: true,
                      phone: true,
                    },
                  },
                },
              },

              request: {
                select: {
                  subject: true,
                  mode: true,
                  schedule: true,

                  child: {
                    select: {
                      name: true,
                      grade: true,
                    },
                  },
                },
              },
            },
          },
        },

        orderBy: [
          { date: "desc" },
          { createdAt: "desc" },
        ],
      }),

      db.sessionLog.groupBy({
        by: ["status"],

        _count: {
          _all: true,
        },
      }),

      db.sessionLog.aggregate({
        where: {
          status: "APPROVED",
        },

        _sum: {
          hours: true,
          billedAmount: true,
          tutorAmount: true,
          adminAmount: true,
        },
      }),

    ]);

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  const today = platformToday();

  const messages: Record<string, string> = {
    approved:
      "Session approved. Financial snapshots saved.",
    disputed:
      "Session marked as disputed.",
    rejected:
      "Session rejected. No charges were generated.",
    corrected:
      "Correction saved. Review and approve the corrected session.",
  };

  const errors: Record<string, string> = {
    invalid:
      "Check the submitted information.",
    unavailable:
      "This session is unavailable.",
    reviewed:
      "This session has already been reviewed or changed.",
    conflict:
      "Another administrator changed the record. Refresh and try again.",
    reason:
      "A reason is required for this decision.",
    confirmation:
      "Confirm the session with the parent before approving.",
    date:
      "The session date or contract is not eligible.",
    hours:
      "A tutor cannot log over 24 hours on one date.",
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">

      <div className="mb-7">

        <p className="text-sm font-semibold uppercase tracking-widest text-teal-700">
          Administration
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Session reviews
        </h1>

        <p className="mt-3 text-slate-500">
          Confirm teaching hours before recording
          charges and tutor earnings.
        </p>

      </div>

      {params.success && (
        <div className="alert-success mb-6">
          {messages[params.success] || "Record updated."}
        </div>
      )}

      {params.error && (
        <div className="alert-error mb-6">
          {errors[params.error] || "Action failed."}
        </div>
      )}

      <section className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <div className="card">
          <p className="text-sm text-slate-500">
            Approved hours
          </p>

          <p className="mt-3 text-2xl font-bold">
            {summary._sum.hours?.toFixed(2) || "0.00"}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Total billed
          </p>

          <p className="mt-3 break-words text-xl font-bold">
            {currency}{" "}
            {summary._sum.billedAmount?.toFixed(2) || "0.00"}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Tutor earnings
          </p>

          <p className="mt-3 break-words text-xl font-bold text-teal-700">
            {currency}{" "}
            {summary._sum.tutorAmount?.toFixed(2) || "0.00"}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Commission earned
          </p>

          <p className="mt-3 break-words text-xl font-bold text-blue-700">
            {currency}{" "}
            {summary._sum.adminAmount?.toFixed(2) || "0.00"}
          </p>
        </div>

      </section>

      <p className="mb-6 text-xs text-slate-500">
        All-time approved amounts. These figures are
        not proof of collection or payment.
      </p>

      <nav className="mb-7 flex flex-wrap gap-2">

        {statuses.map((status) => {
          const count =
            counts.find(
              (item) => item.status === status
            )?._count._all || 0;

          return (
            <Link
              key={status}
              href={`/admin/sessions?status=${status}`}
              className={
                selected === status
                  ? "btn"
                  : "btn btn-secondary"
              }
            >
              {status.charAt(0) +
                status.slice(1).toLowerCase()}
              {" "}({count})
            </Link>
          );
        })}

      </nav>

      {logs.length === 0 && (
        <section className="card py-14 text-center">

          <h2 className="text-xl font-bold">
            No sessions found
          </h2>

          <p className="mt-3 text-slate-500">
            There are no sessions in this category.
          </p>

        </section>
      )}

      <div className="space-y-7">

        {logs.map((log) => {
          const contract = log.contract;

          const preview =
            log.status === "SUBMITTED"
              ? calculateSessionMoney(
                  log.hours,
                  contract.hourlyRate,
                  contract.commissionPercent
                )
              : null;

          const rate =
            log.status === "APPROVED"
              ? log.rateSnapshot
              : contract.hourlyRate;

          const commission =
            log.status === "APPROVED"
              ? log.commissionSnapshot
              : contract.commissionPercent;

          const billed =
            log.status === "APPROVED"
              ? log.billedAmount
              : preview?.billedAmount;

          const tutorAmount =
            log.status === "APPROVED"
              ? log.tutorAmount
              : preview?.tutorAmount;

          const adminAmount =
            log.status === "APPROVED"
              ? log.adminAmount
              : preview?.adminAmount;

          const end = contract.endDate
            ? formatSessionDate(contract.endDate)
            : today;

          return (
            <article key={log.id} className="card">

              <div className="flex flex-wrap items-start justify-between gap-5">

                <div>

                  <h2 className="text-2xl font-bold">
                    {contract.request.subject}
                  </h2>

                  <p className="mt-2 text-slate-500">
                    {contract.request.child.name}
                    {" · "}
                    {contract.request.child.grade}
                  </p>

                </div>

                <SessionBadge status={log.status} />

              </div>

              <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 sm:grid-cols-2 lg:grid-cols-4">

                <div>
                  <p className="text-sm text-slate-500">
                    Tutor
                  </p>

                  <p className="mt-2 font-semibold">
                    {contract.tutor.user.name}
                  </p>

                  <p className="mt-1 text-sm">
                    {contract.tutor.user.phone}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Parent
                  </p>

                  <p className="mt-2 font-semibold">
                    {contract.parent.user.name}
                  </p>

                  <a
                    href={`tel:${contract.parent.user.phone}`}
                    className="mt-1 block font-semibold text-teal-700"
                  >
                    {contract.parent.user.phone}
                  </a>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Teaching date
                  </p>

                  <p className="mt-2 font-semibold">
                    {formatSessionDate(log.date)}
                  </p>

                  <p className="mt-1 text-sm">
                    {contract.request.mode}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Hours taught
                  </p>

                  <p className="mt-2 text-2xl font-bold">
                    {log.hours.toFixed(2)}
                  </p>
                </div>

              </div>

              <div className="mt-6">

                <h3 className="font-semibold">
                  Preferred schedule
                </h3>

                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-500">
                  {contract.request.schedule}
                </p>

              </div>

              <div className="mt-6">

                <h3 className="font-semibold">
                  Lesson taught
                </h3>

                <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-600">
                  {log.lessonTaught}
                </p>

              </div>

              {log.extraNotes && (
                <div className="mt-5">

                  <h3 className="font-semibold">
                    Tutor notes
                  </h3>

                  <p className="mt-2 whitespace-pre-wrap text-slate-600">
                    {log.extraNotes}
                  </p>

                </div>
              )}

              {log.approvalNote && (
                <div className="mt-5 rounded-xl bg-blue-50 p-4 text-blue-900">

                  <p className="font-semibold">
                    Review note
                  </p>

                  <p className="mt-2 whitespace-pre-wrap">
                    {log.approvalNote}
                  </p>

                </div>
              )}

              {(
                log.status === "APPROVED" ||
                log.status === "SUBMITTED"
              ) && (
                <section className="mt-6 rounded-xl border border-teal-100 bg-teal-50 p-5">

                  <h3 className="font-bold text-teal-900">
                    {log.status === "APPROVED"
                      ? "Recorded financial amounts"
                      : "Financial preview on approval"}
                  </h3>

                  <p className="mt-2 text-sm text-teal-800">
                    Hourly rate: {currency}{" "}
                    {rate?.toFixed(2)}
                    {" · "}
                    Commission: {commission?.toFixed(2)}%
                  </p>

                  <div className="mt-5 grid gap-5 md:grid-cols-3">

                    <div>
                      <p className="text-sm text-teal-800">
                        Parent charge
                      </p>

                      <p className="mt-2 text-lg font-bold">
                        {currency} {billed?.toFixed(2)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-teal-800">
                        Tutor earnings
                      </p>

                      <p className="mt-2 text-lg font-bold">
                        {currency} {tutorAmount?.toFixed(2)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-teal-800">
                        Admin commission
                      </p>

                      <p className="mt-2 text-lg font-bold">
                        {currency} {adminAmount?.toFixed(2)}
                      </p>
                    </div>

                  </div>

                </section>
              )}

              {(
                log.status === "SUBMITTED" ||
                log.status === "DISPUTED"
              ) && (
                <SessionReviewForm
                  logId={log.id}
                  status={log.status}
                  date={formatSessionDate(log.date)}
                  hours={log.hours.toFixed(2)}
                  lesson={log.lessonTaught}
                  minimumDate={
                    formatSessionDate(contract.startDate)
                  }
                  maximumDate={
                    end < today ? end : today
                  }
                />
              )}

              {log.approvedAt && (
                <p className="mt-5 text-xs text-slate-500">
                  Approved on{" "}
                  {log.approvedAt.toISOString().slice(0, 10)}
                </p>
              )}

            </article>
          );
        })}

      </div>
    </div>
  );
}
''')


# ============================================================
# 15. PARENT APPROVED SESSION HISTORY
# ============================================================

write("src/app/parent/sessions/page.tsx", r'''
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import ParentNavigation from "@/components/ParentNavigation";
import { formatSessionDate } from "@/lib/session-dates";

export default async function ParentSessionsPage() {
  const parent = await requireRole("PARENT");

  // A parent can view only approved records
  // for contracts belonging to their own family.
  const where = {
    status: "APPROVED" as const,

    contract: {
      parentId: parent.id,

      request: {
        parentId: parent.id,

        child: {
          parentId: parent.id,
        },
      },
    },
  };

  const [logs, totals] = await Promise.all([

    db.sessionLog.findMany({
      where,

      select: {
        id: true,
        date: true,
        hours: true,
        lessonTaught: true,
        billedAmount: true,

        contract: {
          select: {
            tutor: {
              select: {
                user: {
                  select: {
                    name: true,
                  },
                },
              },
            },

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

      orderBy: [
        { date: "desc" },
        { createdAt: "desc" },
      ],
    }),

    db.sessionLog.aggregate({
      where,

      _sum: {
        hours: true,
        billedAmount: true,
      },

      _count: {
        _all: true,
      },
    }),

  ]);

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">

      <h1 className="mb-6 text-3xl font-bold">
        Session history
      </h1>

      <ParentNavigation />

      <div className="mb-7 grid gap-5 md:grid-cols-3">

        <div className="card">
          <p className="text-sm text-slate-500">
            Approved sessions
          </p>

          <p className="mt-3 text-3xl font-bold">
            {totals._count._all}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Total approved hours
          </p>

          <p className="mt-3 text-3xl font-bold">
            {totals._sum.hours?.toFixed(2) || "0.00"}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Total approved charges
          </p>

          <p className="mt-3 break-words text-2xl font-bold text-teal-700">
            {currency}{" "}
            {totals._sum.billedAmount?.toFixed(2) || "0.00"}
          </p>
        </div>

      </div>

      <div className="mb-7 rounded-xl bg-teal-50 p-5 text-sm leading-6 text-teal-900">
        Only administrator-approved teaching sessions
        appear here. No action is required from you.
        Total charges do not subtract payments already made.
      </div>

      {logs.length === 0 && (
        <section className="card text-center">

          <h2 className="text-xl font-bold">
            No approved sessions yet
          </h2>

          <p className="mt-3 text-slate-500">
            Your children's approved lessons will
            appear here.
          </p>

        </section>
      )}

      <div className="space-y-5">

        {logs.map((log) => (
          <article key={log.id} className="card">

            <div className="flex flex-wrap items-start justify-between gap-4">

              <div>
                <h2 className="text-xl font-bold">
                  {log.contract.request.subject}
                </h2>

                <p className="mt-2 text-slate-500">
                  {log.contract.request.child.name}
                </p>
              </div>

              <span className="badge bg-emerald-100 text-emerald-800">
                APPROVED
              </span>

            </div>

            <div className="mt-5 grid gap-5 rounded-xl bg-slate-50 p-5 sm:grid-cols-2 lg:grid-cols-4">

              <div>
                <p className="text-sm text-slate-500">
                  Tutor
                </p>

                <p className="mt-2 font-semibold">
                  {log.contract.tutor.user.name}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Date
                </p>

                <p className="mt-2 font-semibold">
                  {formatSessionDate(log.date)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Hours
                </p>

                <p className="mt-2 font-semibold">
                  {log.hours.toFixed(2)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Charge
                </p>

                <p className="mt-2 font-bold text-teal-700">
                  {currency}{" "}
                  {log.billedAmount?.toFixed(2)}
                </p>
              </div>

            </div>

            <h3 className="mt-6 font-semibold">
              Lesson taught
            </h3>

            <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-600">
              {log.lessonTaught}
            </p>

          </article>
        ))}

      </div>
    </div>
  );
}
''')


# ============================================================
# 16. AUTOMATED MONEY CALCULATION TESTS
# ============================================================

write("tests/session-money.test.ts", r'''
import assert from "node:assert/strict";
import { Prisma } from "@prisma/client";

import {
  calculateSessionMoney,
} from "../src/lib/session-money";

const decimal = (value: string) =>
  new Prisma.Decimal(value);

const cases = [
  {
    hours: "2",
    rate: "500",
    commission: "30",
    billed: "1000.00",
    admin: "300.00",
    tutor: "700.00",
  },

  {
    hours: "1.5",
    rate: "500",
    commission: "30",
    billed: "750.00",
    admin: "225.00",
    tutor: "525.00",
  },

  {
    hours: "2.25",
    rate: "300",
    commission: "25",
    billed: "675.00",
    admin: "168.75",
    tutor: "506.25",
  },

  {
    hours: "1",
    rate: "100",
    commission: "0",
    billed: "100.00",
    admin: "0.00",
    tutor: "100.00",
  },

  {
    hours: "1",
    rate: "100",
    commission: "100",
    billed: "100.00",
    admin: "100.00",
    tutor: "0.00",
  },

  {
    hours: "1",
    rate: "10.05",
    commission: "30",
    billed: "10.05",
    admin: "3.02",
    tutor: "7.03",
  },
];

for (const item of cases) {
  const result = calculateSessionMoney(
    decimal(item.hours),
    decimal(item.rate),
    decimal(item.commission)
  );

  assert.equal(
    result.billedAmount.toFixed(2),
    item.billed
  );

  assert.equal(
    result.adminAmount.toFixed(2),
    item.admin
  );

  assert.equal(
    result.tutorAmount.toFixed(2),
    item.tutor
  );

  assert.ok(
    result.adminAmount
      .plus(result.tutorAmount)
      .equals(result.billedAmount)
  );

  console.log(
    "PASS:",
    item.hours,
    "hours at",
    item.rate,
    "commission",
    item.commission + "%"
  );
}

assert.throws(() => {
  calculateSessionMoney(
    decimal("-1"),
    decimal("500"),
    decimal("30")
  );
});

assert.throws(() => {
  calculateSessionMoney(
    decimal("1"),
    decimal("500"),
    decimal("101")
  );
});

assert.throws(() => {
  calculateSessionMoney(
    decimal("25"),
    decimal("500"),
    decimal("30")
  );
});

console.log("All session financial tests passed.");
''')


# ============================================================
# 17. DOCUMENTATION
# ============================================================

write("STEP3_README.md", r'''
# TutorConnect - Step 3

## Features

- Daily tutoring session submission
- Required lesson description
- Optional tutor notes
- Session approval by administrators
- Phone confirmation recording
- Session disputes
- Disputed session corrections
- Rejected session handling
- Exact financial snapshots
- Tutor earnings history
- Parent approved session history
- Audit records

## Run

    npm run typecheck
    npx tsx tests/session-money.test.ts
    npm run dev

## Tutor pages

    /tutor/log
    /tutor/logs
    /tutor/earnings
    /tutor/contracts

## Administrator pages

    /admin/sessions
    /admin/sessions?status=SUBMITTED
    /admin/sessions?status=APPROVED
    /admin/sessions?status=DISPUTED
    /admin/sessions?status=REJECTED

## Parent pages

    /parent/sessions

## Financial calculation

Approved session charge:

    hours * hourly rate

Commission:

    rounded charge * commission percentage / 100

Tutor amount:

    rounded charge - rounded commission

Amounts use Decimal arithmetic with two decimal
places and half-up rounding.

Only approved sessions receive:

- rateSnapshot
- commissionSnapshot
- billedAmount
- tutorAmount
- adminAmount
- approvedAt

Future contract changes do not alter recorded amounts.

## Session status transitions

SUBMITTED -> APPROVED
SUBMITTED -> DISPUTED
DISPUTED -> SUBMITTED after correction
DISPUTED -> REJECTED

Approved and rejected records cannot be edited
through these actions.

## Authorization

Tutors can submit sessions only for their own
eligible active contracts.

Parents see only approved logs associated with
their own family.

Parent views exclude internal notes, tutor earnings,
administrator commission and review notes.

Administrators conduct session approvals.

## Important

Earnings are distinct from actual payouts.
Approved charges are distinct from collected money.

Salary payments, parent payments, invoicing and
collection-based payout eligibility belong to Step 4.

The phone confirmation checkbox records an
administrator declaration. It does not make a call
or independently verify a phone conversation.

Use dummy information during local testing.
''')


# ============================================================
# 18. BACKUP AND INSTALLATION
# ============================================================

print("Preparing update...")
print()

modified = []
created = []

for filename in files:
    destination = ROOT / filename

    if destination.exists():
        backup_file = BACKUP / filename

        backup_file.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        shutil.copy2(destination, backup_file)
        modified.append(filename)

    else:
        created.append(filename)


manifest = {
    "step": 3,
    "timestamp": timestamp,
    "modified_files": modified,
    "created_files": created,
}

(BACKUP / "manifest.json").write_text(
    json.dumps(manifest, indent=2),
    encoding="utf-8"
)


try:
    for filename, content in files.items():
        destination = ROOT / filename

        destination.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        destination.write_text(
            content,
            encoding="utf-8"
        )

        if filename in modified:
            print("[UPDATED]", filename)
        else:
            print("[CREATED]", filename)

except Exception:
    print()
    print("Installation failed. Restoring source files...")

    for filename in modified:
        shutil.copy2(
            BACKUP / filename,
            ROOT / filename
        )

    for filename in created:
        destination = ROOT / filename

        if destination.exists():
            destination.unlink()

    raise


print()
print("=" * 60)
print("       STEP 3 SOURCE UPDATE INSTALLED")
print("=" * 60)
print()
print("Files created:", len(created))
print("Files updated:", len(modified))
print()
print("Database schema: UNCHANGED")
print("Existing accounts: UNCHANGED")
print("Existing contracts: UNCHANGED")
print("Uploaded documents: UNCHANGED")
print("Environment configuration: UNCHANGED")
print()
print("Backup folder:")
print(BACKUP)
print()
print("Run the following commands:")
print()
print("   npm run typecheck")
print("   npx tsx tests/session-money.test.ts")
print("   npm run dev")
print()
print("NEW PAGES")
print("---------------------------------------------")
print("Tutor session:")
print("http://localhost:3000/tutor/log")
print()
print("Tutor logs:")
print("http://localhost:3000/tutor/logs")
print()
print("Tutor earnings:")
print("http://localhost:3000/tutor/earnings")
print()
print("Admin review:")
print("http://localhost:3000/admin/sessions")
print()
print("Parent history:")
print("http://localhost:3000/parent/sessions")
print()
print("Local application testing is still required.")
print("=" * 60)