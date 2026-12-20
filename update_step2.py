from pathlib import Path
from datetime import datetime
import textwrap
import shutil
import json

ROOT = Path(__file__).resolve().parent

if not (ROOT / "package.json").exists():
    raise SystemExit(
        "Place update_step2.py inside your TutorConnect folder."
    )

if not (ROOT / "prisma/schema.prisma").exists():
    raise SystemExit("Prisma schema not found.")

package = json.loads(
    (ROOT / "package.json").read_text(encoding="utf-8")
)

if package.get("name") != "tutorconnect":
    raise SystemExit("This does not appear to be TutorConnect.")

schema = (ROOT / "prisma/schema.prisma").read_text(
    encoding="utf-8"
)

for model in [
    "Parent",
    "Child",
    "TutorRequest",
    "Contract",
    "Tutor",
    "AuditLog",
]:
    if f"model {model} " not in schema:
        raise SystemExit(
            f"Required Prisma model missing: {model}"
        )

timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

BACKUP = ROOT.parent / (
    "TutorConnect_step2_backup_" + timestamp
)

BACKUP.mkdir(exist_ok=False)

pending_files = {}

print("=" * 55)
print("       TUTORCONNECT - STEP 2 UPDATE")
print("=" * 55)
print()
print("Project:", ROOT)
print("Backup:", BACKUP)
print()


def write(filename, content):
    pending_files[filename] = (
        textwrap.dedent(content).lstrip("\n")
    )


# ============================================================
# 1. PARENT REGISTRATION
# ============================================================

write("src/actions/parent-register.ts", r'''
"use server";

import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";

const coordinate = (maximum: number) =>
  z.string().trim().refine((value) => {
    if (value === "") return true;

    if (!/^-?\d{1,3}(\.\d{1,6})?$/.test(value)) {
      return false;
    }

    return Math.abs(Number(value)) <= maximum;
  });

const schema = z.object({
  name: z.string().trim().min(2).max(100),

  email: z.string().trim().email().max(254),

  phone: z.string().trim()
    .regex(/^\+?[0-9 ()-]{7,24}$/)
    .refine((value) => {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 15;
    }),

  password: z.string().min(10).max(72)
    .refine((value) =>
      Buffer.byteLength(value, "utf8") <= 72
    ),

  address: z.string().trim().min(3).max(300),

  city: z.string().trim().min(2).max(100),

  latitude: coordinate(90),

  longitude: coordinate(180),
});

function registrationError(message: string): never {
  redirect(
    "/register/parent?error=" +
    encodeURIComponent(message)
  );
}

export async function registerParent(form: FormData) {
  const result = schema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    phone: form.get("phone"),
    password: form.get("password"),
    address: form.get("address"),
    city: form.get("city"),
    latitude: form.get("latitude") || "",
    longitude: form.get("longitude") || "",
  });

  if (!result.success) {
    const field = result.error.issues[0]?.path[0];

    registrationError(
      `Please check your ${String(field || "registration")} information.`
    );
  }

  const data = result.data;

  if (data.password !== form.get("confirmPassword")) {
    registrationError("Passwords do not match.");
  }

  if (Boolean(data.latitude) !== Boolean(data.longitude)) {
    registrationError(
      "Provide both coordinates or leave both empty."
    );
  }

  const email = data.email.toLowerCase();

  const existing = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    registrationError(
      "An account with this email already exists."
    );
  }

  const passwordHash = await bcrypt.hash(
    data.password,
    12
  );

  try {
    await db.user.create({
      data: {
        name: data.name,
        email,
        phone: data.phone,
        passwordHash,
        role: "PARENT",

        parent: {
          create: {
            address: data.address,
            city: data.city,

            latitude: data.latitude
              ? new Prisma.Decimal(data.latitude)
              : null,

            longitude: data.longitude
              ? new Prisma.Decimal(data.longitude)
              : null,
          },
        },
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      registrationError(
        "An account with this email already exists."
      );
    }

    throw error;
  }

  redirect("/login?parentRegistered=1");
}
''')


# ============================================================
# 2. PARENT REGISTRATION PAGE
# ============================================================

write("src/app/register/parent/page.tsx", r'''
import Link from "next/link";
import { registerParent } from "@/actions/parent-register";
import SubmitButton from "@/components/SubmitButton";

export default async function ParentRegistration({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">

      <div className="mb-8">
        <p className="text-sm font-bold uppercase tracking-widest text-teal-700">
          Parent registration
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Find the right tutor for your child
        </h1>

        <p className="mt-3 text-slate-500">
          Create your account, add your children
          and request a qualified tutor.
        </p>
      </div>

      {params.error && (
        <div className="alert-error mb-6">
          {params.error}
        </div>
      )}

      <form
        action={registerParent}
        className="space-y-6"
      >

        <section className="card">
          <h2 className="mb-6 text-xl font-bold">
            Personal information
          </h2>

          <div className="grid gap-5 md:grid-cols-2">

            <label>
              Full name
              <input
                name="name"
                maxLength={100}
                placeholder="Your full name"
                autoComplete="name"
                required
              />
            </label>

            <label>
              Phone number
              <input
                name="phone"
                type="tel"
                maxLength={25}
                placeholder="+251..."
                autoComplete="tel"
                required
              />
            </label>

            <label className="md:col-span-2">
              Email address
              <input
                name="email"
                type="email"
                maxLength={254}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                name="password"
                minLength={10}
                maxLength={72}
                placeholder="Minimum 10 characters"
                autoComplete="new-password"
                required
              />
            </label>

            <label>
              Confirm password
              <input
                type="password"
                name="confirmPassword"
                minLength={10}
                maxLength={72}
                autoComplete="new-password"
                required
              />
            </label>
          </div>
        </section>

        <section className="card">

          <h2 className="mb-6 text-xl font-bold">
            Home location
          </h2>

          <div className="space-y-5">
            <label>
              City
              <input
                name="city"
                placeholder="Addis Ababa"
                maxLength={100}
                required
              />
            </label>

            <label>
              Address / Neighborhood
              <textarea
                name="address"
                rows={3}
                maxLength={300}
                placeholder="Your neighborhood and residential address"
                required
              />
            </label>

            <div className="grid gap-5 md:grid-cols-2">
              <label>
                Latitude (optional)
                <input
                  name="latitude"
                  type="number"
                  min="-90"
                  max="90"
                  step="0.000001"
                />
              </label>

              <label>
                Longitude (optional)
                <input
                  name="longitude"
                  type="number"
                  min="-180"
                  max="180"
                  step="0.000001"
                />
              </label>
            </div>
          </div>
        </section>

        <SubmitButton label="Create parent account" />

        <p className="text-center text-sm text-slate-500">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-teal-700"
          >
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
''')


# ============================================================
# 3. CHILDREN AND TUTOR REQUEST SERVER ACTIONS
# ============================================================

write("src/actions/parent.ts", r'''
"use server";

import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";

const childSchema = z.object({
  name: z.string().trim().min(2).max(100),
  age: z.coerce.number().int().min(1).max(25),
  grade: z.string().trim().min(1).max(50),
  school: z.string().trim().min(2).max(150),
  notes: z.string().trim().max(2000),
});

function childData(form: FormData) {
  return childSchema.safeParse({
    name: form.get("name"),
    age: form.get("age"),
    grade: form.get("grade"),
    school: form.get("school"),
    notes: form.get("notes") || "",
  });
}

export async function addChild(form: FormData) {
  const user = await requireRole("PARENT");

  const parsed = childData(form);

  if (!parsed.success) {
    redirect("/parent/children?error=invalid");
  }

  await db.child.create({
    data: {
      parentId: user.id,
      ...parsed.data,
    },
  });

  revalidatePath("/parent");
  revalidatePath("/parent/children");

  redirect("/parent/children?success=added");
}

export async function updateChild(form: FormData) {
  const user = await requireRole("PARENT");

  const parsed = childData(form);

  const childId = z.string().cuid().safeParse(
    form.get("childId")
  );

  if (!parsed.success || !childId.success) {
    redirect("/parent/children?error=invalid");
  }

  // Scope the update to the authenticated parent.
  const result = await db.child.updateMany({
    where: {
      id: childId.data,
      parentId: user.id,
    },

    data: parsed.data,
  });

  if (result.count !== 1) {
    redirect("/parent/children?error=unavailable");
  }

  revalidatePath("/parent");
  revalidatePath("/parent/children");

  redirect("/parent/children?success=updated");
}

const requestSchema = z.object({
  childId: z.string().cuid(),

  subject: z.string().trim().min(2).max(80),

  mode: z.enum(["HOME", "ONLINE"]),

  schedule: z.string().trim().min(3).max(1000),

  budget: z.string().trim()
    .regex(/^(0|[1-9]\d{0,8})(\.\d{1,2})?$/)
    .refine((value) =>
      !/^0(?:\.0{1,2})?$/.test(value)
    ),
});

export async function createTutorRequest(
  form: FormData
) {
  const user = await requireRole("PARENT");

  const parsed = requestSchema.safeParse({
    childId: form.get("childId"),
    subject: form.get("subject"),
    mode: form.get("mode"),
    schedule: form.get("schedule"),
    budget: form.get("budget"),
  });

  if (!parsed.success) {
    redirect("/parent/requests/new?error=invalid");
  }

  const data = parsed.data;

  const created = await db.$transaction(async (tx) => {
    // A parent can request tutoring only for their own child.
    const child = await tx.child.findFirst({
      where: {
        id: data.childId,
        parentId: user.id,
      },

      select: {
        id: true,
      },
    });

    if (!child) {
      return false;
    }

    await tx.tutorRequest.create({
      data: {
        parentId: user.id,
        childId: child.id,
        subject: data.subject,
        mode: data.mode,
        schedule: data.schedule,

        budget: new Prisma.Decimal(
          data.budget
        ),

        status: "OPEN",
      },
    });

    return true;
  });

  if (!created) {
    redirect("/parent/requests/new?error=child");
  }

  revalidatePath("/parent");
  revalidatePath("/parent/requests");
  revalidatePath("/admin/requests");

  redirect("/parent/requests?success=1");
}
''')


# ============================================================
# 4. REUSABLE PARENT NAVIGATION
# ============================================================

write("src/components/ParentNavigation.tsx", r'''
import Link from "next/link";

export default function ParentNavigation() {
  const links = [
    ["Dashboard", "/parent"],
    ["My children", "/parent/children"],
    ["My requests", "/parent/requests"],
    ["My tutors", "/parent/tutors"],
  ];

  return (
    <nav className="mb-7 flex flex-wrap items-center gap-2">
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
# 5. PARENT DASHBOARD
# ============================================================

write("src/app/parent/page.tsx", r'''
import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import ParentNavigation from "@/components/ParentNavigation";

export default async function ParentDashboard() {
  const user = await requireRole("PARENT");

  const [
    children,
    openRequests,
    activeContracts,
    requests,
  ] = await Promise.all([

    db.child.findMany({
      where: {
        parentId: user.id,
      },
      orderBy: {
        name: "asc",
      },
    }),

    db.tutorRequest.count({
      where: {
        parentId: user.id,
        status: "OPEN",
      },
    }),

    db.contract.count({
      where: {
        parentId: user.id,
        status: "ACTIVE",
      },
    }),

    db.tutorRequest.findMany({
      where: {
        parentId: user.id,
        child: {
          parentId: user.id,
        },
      },

      include: {
        child: {
          select: {
            name: true,
          },
        },
      },

      orderBy: {
        createdAt: "desc",
      },

      take: 5,
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">

      <div className="hero mb-7 rounded-3xl p-8 text-white">
        <p className="text-sm font-medium text-teal-100">
          Parent Dashboard
        </p>

        <h1 className="mt-3 text-3xl font-bold">
          Welcome, {user.name}
        </h1>

        <p className="mt-3 text-teal-50">
          Manage your children's tutoring from one place.
        </p>
      </div>

      <ParentNavigation />

      <div className="mb-7 grid gap-5 md:grid-cols-3">

        <div className="card">
          <p className="text-sm text-slate-500">
            My children
          </p>

          <p className="mt-3 text-4xl font-bold">
            {children.length}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Open requests
          </p>

          <p className="mt-3 text-4xl font-bold text-amber-600">
            {openRequests}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-slate-500">
            Active contracts
          </p>

          <p className="mt-3 text-4xl font-bold text-teal-700">
            {activeContracts}
          </p>
        </div>

      </div>

      <div className="grid gap-6 lg:grid-cols-2">

        <section className="card">

          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              My children
            </h2>

            <Link
              href="/parent/children"
              className="font-semibold text-teal-700"
            >
              Manage
            </Link>
          </div>

          {children.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center">
              <p className="mb-5 text-slate-500">
                Add your first child to request a tutor.
              </p>

              <Link
                href="/parent/children"
                className="btn"
              >
                + Add child
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {children.map((child) => (
                <div
                  key={child.id}
                  className="rounded-xl bg-slate-50 p-4"
                >
                  <h3 className="font-semibold">
                    {child.name}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Age {child.age} · {child.grade}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {child.school}
                  </p>
                </div>
              ))}
            </div>
          )}

        </section>

        <section className="card">
          <h2 className="mb-6 text-xl font-bold">
            Recent requests
          </h2>

          {requests.length === 0 ? (
            <p className="text-slate-500">
              No tutor requests yet.
            </p>
          ) : (
            <div className="space-y-3">
              {requests.map((request) => (
                <div
                  key={request.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"
                >
                  <div>
                    <p className="font-semibold">
                      {request.subject}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {request.child.name}
                    </p>
                  </div>

                  <span className="badge bg-teal-100 text-teal-800">
                    {request.status}
                  </span>

                </div>
              ))}
            </div>
          )}

          <Link
            href="/parent/requests"
            className="mt-5 inline-block font-semibold text-teal-700"
          >
            View all requests →
          </Link>
        </section>

      </div>
    </div>
  );
}
''')


# ============================================================
# 6. CHILD FORM COMPONENT
# ============================================================

write("src/components/ChildForm.tsx", r'''
import { addChild, updateChild } from "@/actions/parent";
import SubmitButton from "@/components/SubmitButton";

type ChildProfile = {
  id: string;
  name: string;
  age: number;
  grade: string;
  school: string;
  notes: string | null;
};

export default function ChildForm({
  child,
}: {
  child?: ChildProfile;
}) {
  return (
    <form
      action={child ? updateChild : addChild}
      className="space-y-5"
    >
      {child && (
        <input
          type="hidden"
          name="childId"
          value={child.id}
        />
      )}

      <div className="grid gap-5 md:grid-cols-2">

        <label>
          Child's full name

          <input
            name="name"
            defaultValue={child?.name}
            maxLength={100}
            minLength={2}
            required
          />
        </label>

        <label>
          Age

          <input
            name="age"
            type="number"
            defaultValue={child?.age}
            min={1}
            max={25}
            required
          />
        </label>

        <label>
          Grade

          <input
            name="grade"
            defaultValue={child?.grade}
            placeholder="Grade 7"
            maxLength={50}
            required
          />
        </label>

        <label>
          School

          <input
            name="school"
            defaultValue={child?.school}
            maxLength={150}
            required
          />
        </label>

      </div>

      <label>
        Additional notes (optional)

        <textarea
          name="notes"
          rows={4}
          defaultValue={child?.notes || ""}
          maxLength={2000}
          placeholder="Learning goals or additional information"
        />
      </label>

      <SubmitButton
        label={child ? "Save changes" : "Add child"}
      />
    </form>
  );
}
''')


# ============================================================
# 7. CHILDREN MANAGEMENT PAGE
# ============================================================

write("src/app/parent/children/page.tsx", r'''
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import ParentNavigation from "@/components/ParentNavigation";
import ChildForm from "@/components/ChildForm";

export default async function ChildrenPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
  }>;
}) {
  const user = await requireRole("PARENT");

  const params = await searchParams;

  const children = await db.child.findMany({
    where: {
      parentId: user.id,
    },

    orderBy: {
      name: "asc",
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">

      <h1 className="mb-6 text-3xl font-bold">
        My children
      </h1>

      <ParentNavigation />

      {params.success && (
        <div className="alert-success mb-6">
          Child profile saved successfully.
        </div>
      )}

      {params.error && (
        <div className="alert-error mb-6">
          Could not save the child profile.
          Please check the information entered.
        </div>
      )}

      <div className="space-y-5">

        {children.map((child) => (
          <article key={child.id} className="card">

            <h2 className="text-xl font-bold">
              {child.name}
            </h2>

            <div className="mt-3 flex flex-wrap gap-3">
              <span className="badge bg-teal-50 text-teal-800">
                Age {child.age}
              </span>

              <span className="badge bg-blue-50 text-blue-800">
                {child.grade}
              </span>
            </div>

            <p className="mt-4 text-slate-600">
              {child.school}
            </p>

            {child.notes && (
              <p className="mt-3 whitespace-pre-wrap text-sm text-slate-500">
                {child.notes}
              </p>
            )}

            <details className="mt-5">
              <summary className="cursor-pointer font-semibold text-teal-700">
                Edit child profile
              </summary>

              <div className="mt-5">
                <ChildForm child={child} />
              </div>
            </details>

          </article>
        ))}

        <section className="card">
          <h2 className="mb-6 text-xl font-bold">
            + Add a child
          </h2>

          <ChildForm />
        </section>

      </div>
    </div>
  );
}
''')


# ============================================================
# 8. NEW TUTOR REQUEST
# ============================================================

write("src/app/parent/requests/new/page.tsx", r'''
import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { createTutorRequest } from "@/actions/parent";
import ParentNavigation from "@/components/ParentNavigation";
import SubmitButton from "@/components/SubmitButton";

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireRole("PARENT");

  const params = await searchParams;

  const children = await db.child.findMany({
    where: {
      parentId: user.id,
    },

    select: {
      id: true,
      name: true,
      grade: true,
    },

    orderBy: {
      name: "asc",
    },
  });

  const currency = process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">

      <h1 className="mb-6 text-3xl font-bold">
        Request a tutor
      </h1>

      <ParentNavigation />

      {params.error && (
        <div className="alert-error mb-6">
          Please check the request information.
        </div>
      )}

      {children.length === 0 ? (
        <section className="card text-center">
          <h2 className="text-xl font-bold">
            Add a child first
          </h2>

          <p className="mt-3 text-slate-500">
            You need a child profile before requesting
            a tutor.
          </p>

          <Link
            href="/parent/children"
            className="btn mt-6"
          >
            Add child
          </Link>
        </section>
      ) : (
        <form
          action={createTutorRequest}
          className="card space-y-6"
        >

          <label>
            Select child

            <select
              name="childId"
              defaultValue=""
              required
            >
              <option value="" disabled>
                Choose a child
              </option>

              {children.map((child) => (
                <option
                  key={child.id}
                  value={child.id}
                >
                  {child.name} — {child.grade}
                </option>
              ))}
            </select>
          </label>

          <label>
            Subject

            <input
              name="subject"
              placeholder="Mathematics"
              maxLength={80}
              required
            />
          </label>

          <label>
            Teaching mode

            <select
              name="mode"
              defaultValue="HOME"
              required
            >
              <option value="HOME">
                Home tutoring
              </option>

              <option value="ONLINE">
                Online tutoring
              </option>
            </select>
          </label>

          <label>
            Preferred schedule

            <textarea
              name="schedule"
              rows={4}
              maxLength={1000}
              placeholder="Monday, Wednesday and Friday from 5 PM to 7 PM"
              required
            />
          </label>

          <label>
            Preferred hourly budget ({currency})

            <input
              type="number"
              name="budget"
              min="0.01"
              max="999999999.99"
              step="0.01"
              placeholder="500.00"
              required
            />
          </label>

          <div className="rounded-xl bg-teal-50 p-4 text-sm leading-6 text-teal-800">
            Our administrator will review your request
            and assign an approved tutor. Tutor contact
            information becomes available after assignment.
          </div>

          <SubmitButton label="Submit tutor request" />

        </form>
      )}
    </div>
  );
}
''')


# ============================================================
# 9. PARENT REQUEST HISTORY
# ============================================================

write("src/app/parent/requests/page.tsx", r'''
import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import ParentNavigation from "@/components/ParentNavigation";

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string }>;
}) {
  const user = await requireRole("PARENT");

  const params = await searchParams;

  const requests = await db.tutorRequest.findMany({
    where: {
      parentId: user.id,
      child: {
        parentId: user.id,
      },
    },

    include: {
      child: {
        select: {
          name: true,
          grade: true,
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  const statusColors = {
    OPEN: "bg-amber-100 text-amber-800",
    ASSIGNED: "bg-emerald-100 text-emerald-800",
    CLOSED: "bg-slate-200 text-slate-700",
  };

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">

      <h1 className="mb-6 text-3xl font-bold">
        My tutor requests
      </h1>

      <ParentNavigation />

      {params.success && (
        <div className="alert-success mb-6">
          Your tutor request has been submitted.
        </div>
      )}

      {requests.length === 0 && (
        <div className="card text-center">
          <p className="text-slate-500">
            You haven't submitted any tutor requests.
          </p>

          <Link
            href="/parent/requests/new"
            className="btn mt-5"
          >
            Request a tutor
          </Link>
        </div>
      )}

      <div className="space-y-5">
        {requests.map((request) => (
          <article key={request.id} className="card">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>
                <h2 className="text-xl font-bold">
                  {request.subject}
                </h2>

                <p className="mt-2 text-slate-500">
                  {request.child.name}
                  {" · "}
                  {request.child.grade}
                </p>
              </div>

              <span
                className={`badge ${statusColors[request.status]}`}
              >
                {request.status}
              </span>

            </div>

            <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-5 md:grid-cols-3">

              <div>
                <p className="text-sm text-slate-500">
                  Mode
                </p>

                <p className="mt-1 font-semibold">
                  {request.mode}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Hourly budget
                </p>

                <p className="mt-1 font-semibold">
                  {currency} {request.budget.toFixed(2)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Submitted
                </p>

                <p className="mt-1 font-semibold">
                  {request.createdAt.toISOString().slice(0, 10)}
                </p>
              </div>

            </div>

            <p className="mt-5 whitespace-pre-wrap text-slate-600">
              {request.schedule}
            </p>

            {request.status === "ASSIGNED" && (
              <Link
                href="/parent/tutors"
                className="btn mt-5"
              >
                View assigned tutor
              </Link>
            )}

          </article>
        ))}
      </div>
    </div>
  );
}
''')


# ============================================================
# 10. ASSIGNED TUTORS
# ============================================================

write("src/app/parent/tutors/page.tsx", r'''
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import ParentNavigation from "@/components/ParentNavigation";

export default async function AssignedTutorsPage() {
  const user = await requireRole("PARENT");

  const contracts = await db.contract.findMany({
    where: {
      parentId: user.id,
      status: "ACTIVE",

      request: {
        parentId: user.id,
        status: "ASSIGNED",
        child: {
          parentId: user.id,
        },
      },
    },

    select: {
      id: true,
      hourlyRate: true,
      startDate: true,

      request: {
        select: {
          subject: true,
          schedule: true,
          mode: true,

          child: {
            select: {
              name: true,
            },
          },
        },
      },

      tutor: {
        select: {
          bio: true,

          user: {
            select: {
              name: true,
              email: true,
              phone: true,
            },
          },
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">

      <h1 className="mb-6 text-3xl font-bold">
        My tutors
      </h1>

      <ParentNavigation />

      {contracts.length === 0 && (
        <div className="card text-center">
          <h2 className="text-xl font-bold">
            No active tutors yet
          </h2>

          <p className="mt-3 text-slate-500">
            Assigned tutors will appear here once
            your request is approved and assigned.
          </p>
        </div>
      )}

      <div className="space-y-6">
        {contracts.map((contract) => (
          <article key={contract.id} className="card">

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">
                  {contract.tutor.user.name}
                </h2>

                <p className="mt-2 text-slate-500">
                  {contract.request.subject}
                  {" for "}
                  {contract.request.child.name}
                </p>
              </div>

              <span className="badge bg-emerald-100 text-emerald-800">
                ACTIVE
              </span>
            </div>

            <p className="mt-5 whitespace-pre-wrap leading-7 text-slate-600">
              {contract.tutor.bio}
            </p>

            <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 md:grid-cols-2">

              <div>
                <p className="text-sm text-slate-500">
                  Phone number
                </p>

                <a
                  className="mt-1 block font-semibold text-teal-700"
                  href={`tel:${contract.tutor.user.phone}`}
                >
                  {contract.tutor.user.phone}
                </a>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Email
                </p>

                <a
                  className="mt-1 block break-all font-semibold text-teal-700"
                  href={`mailto:${contract.tutor.user.email}`}
                >
                  {contract.tutor.user.email}
                </a>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Hourly rate
                </p>

                <p className="mt-1 font-semibold">
                  {currency} {contract.hourlyRate.toFixed(2)}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Start date
                </p>

                <p className="mt-1 font-semibold">
                  {contract.startDate.toISOString().slice(0, 10)}
                </p>
              </div>

            </div>

            <div className="mt-5">
              <p className="font-semibold">
                Schedule · {contract.request.mode}
              </p>

              <p className="mt-2 whitespace-pre-wrap text-slate-600">
                {contract.request.schedule}
              </p>
            </div>

          </article>
        ))}
      </div>
    </div>
  );
}
''')


# ============================================================
# 11. ADMIN NAVIGATION
# ============================================================

write("src/components/AdminNavigation.tsx", r'''
import Link from "next/link";

export default function AdminNavigation() {
  const links = [
    ["Tutors", "/admin"],
    ["Parents", "/admin/parents"],
    ["Tutor requests", "/admin/requests"],
    ["Contracts", "/admin/contracts"],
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


write("src/app/admin/layout.tsx", r'''
import { requireRole } from "@/lib/access";
import AdminNavigation from "@/components/AdminNavigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole("ADMIN");

  return (
    <>
      <div className="mx-auto max-w-7xl px-5 pt-8">
        <AdminNavigation />
      </div>

      {children}
    </>
  );
}
''')


# ============================================================
# 12. ADMIN PARENTS PAGE
# ============================================================

write("src/app/admin/parents/page.tsx", r'''
import { db } from "@/lib/db";
import { requireRole } from "@/lib/access";

export default async function AdminParentsPage() {
  await requireRole("ADMIN");

  const parents = await db.parent.findMany({
    select: {
      userId: true,
      address: true,
      city: true,
      latitude: true,
      longitude: true,

      user: {
        select: {
          name: true,
          phone: true,
          email: true,
          createdAt: true,
        },
      },

      children: {
        select: {
          id: true,
          name: true,
          age: true,
          grade: true,
          school: true,
          notes: true,
        },
      },

      _count: {
        select: {
          requests: true,
          contracts: true,
        },
      },
    },

    orderBy: {
      user: {
        createdAt: "desc",
      },
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">

      <div className="mb-7">
        <h1 className="text-3xl font-bold">
          Registered parents
        </h1>

        <p className="mt-2 text-slate-500">
          {parents.length} registered parent accounts
        </p>
      </div>

      {parents.length === 0 && (
        <div className="card text-center">
          No parents have registered yet.
        </div>
      )}

      <div className="space-y-6">
        {parents.map((parent) => (
          <article
            key={parent.userId}
            className="card"
          >
            <h2 className="text-xl font-bold">
              {parent.user.name}
            </h2>

            <div className="mt-5 grid gap-5 md:grid-cols-2">

              <div>
                <p className="text-sm text-slate-500">
                  Email
                </p>

                <p className="break-all font-medium">
                  {parent.user.email}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Phone
                </p>

                <p className="font-medium">
                  {parent.user.phone}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  Location
                </p>

                <p className="font-medium">
                  {parent.city} — {parent.address}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">
                  GPS coordinates
                </p>

                <p className="font-medium">
                  {parent.latitude !== null &&
                   parent.longitude !== null
                    ? `${parent.latitude.toString()}, ${parent.longitude.toString()}`
                    : "Not provided"}
                </p>
              </div>

            </div>

            <div className="mt-5 flex flex-wrap gap-3">

              <span className="badge bg-teal-50 text-teal-800">
                {parent.children.length} children
              </span>

              <span className="badge bg-blue-50 text-blue-800">
                {parent._count.requests} requests
              </span>

              <span className="badge bg-purple-50 text-purple-800">
                {parent._count.contracts} contracts
              </span>

            </div>

            <details className="mt-5">
              <summary className="cursor-pointer font-semibold text-teal-700">
                View children
              </summary>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {parent.children.map((child) => (
                  <div
                    key={child.id}
                    className="rounded-xl bg-slate-50 p-5"
                  >
                    <p className="font-semibold">
                      {child.name}
                    </p>

                    <p className="mt-2 text-sm">
                      Age {child.age} · {child.grade}
                    </p>

                    <p className="mt-2 text-sm text-slate-500">
                      {child.school}
                    </p>

                    {child.notes && (
                      <p className="mt-3 whitespace-pre-wrap text-sm text-slate-500">
                        {child.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </details>

          </article>
        ))}
      </div>
    </div>
  );
}
''')


# ============================================================
# 13. TUTOR MATCHING LOGIC
# ============================================================

write("src/lib/tutor-matching.ts", r'''
type TutorMatchProfile = {
  subjects: string[];
  area: string;
};

type RequestMatchProfile = {
  subject: string;
  mode: "HOME" | "ONLINE";

  parent: {
    city: string;
    address: string;
  };
};

function normalize(value: string) {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function tutorMatches(
  tutor: TutorMatchProfile,
  request: RequestMatchProfile
) {
  const subject = normalize(request.subject);

  const subjectMatches = tutor.subjects.some(
    (item) => normalize(item) === subject
  );

  if (!subjectMatches) {
    return false;
  }

  // Online requests do not require a local area match.
  if (request.mode === "ONLINE") {
    return true;
  }

  const city = normalize(request.parent.city);

  const address = normalize(request.parent.address);

  const areas = tutor.area
    .split(/[,;]/)
    .map(normalize)
    .filter(Boolean);

  return areas.some((area) => {
    if (area === city) {
      return true;
    }

    const escaped = area.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    return new RegExp(
      `(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`,
      "u"
    ).test(address);
  });
}
''')


# ============================================================
# 14. ADMIN ASSIGNMENT SERVER ACTION
# ============================================================

write("src/actions/contracts.ts", r'''
"use server";

import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { tutorMatches } from "@/lib/tutor-matching";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(
      `${value}T00:00:00.000Z`
    );

    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value &&
      value >= "1900-01-01"
    );
  });

const assignmentSchema = z.object({
  requestId: z.string().cuid(),
  tutorId: z.string().cuid(),

  hourlyRate: z.string()
    .trim()
    .regex(/^(0|[1-9]\d{0,8})(\.\d{1,2})?$/)
    .refine((value) =>
      !/^0(?:\.0{1,2})?$/.test(value)
    ),

  commissionPercent: z.string()
    .trim()
    .regex(/^(?:100(?:\.0{1,2})?|(?:0|[1-9]\d?)(?:\.\d{1,2})?)$/),

  startDate: dateSchema,
});

export async function assignTutor(form: FormData) {
  const admin = await requireRole("ADMIN");

  const result = assignmentSchema.safeParse({
    requestId: form.get("requestId"),
    tutorId: form.get("tutorId"),
    hourlyRate: form.get("hourlyRate"),
    commissionPercent: form.get("commissionPercent"),
    startDate: form.get("startDate"),
  });

  if (!result.success) {
    redirect("/admin/requests?error=invalid");
  }

  const data = result.data;

  let assigned = false;

  try {
    assigned = await db.$transaction(
      async (tx) => {
        const request = await tx.tutorRequest.findFirst({
          where: {
            id: data.requestId,
            status: "OPEN",
            parent: {
              user: {
                status: "ACTIVE",
                role: "PARENT",
              },
            },
          },

          include: {
            parent: {
              select: {
                city: true,
                address: true,
              },
            },

            child: {
              select: {
                parentId: true,
              },
            },
          },
        });

        if (
          !request ||
          request.child.parentId !== request.parentId
        ) {
          return false;
        }

        // Never trust tutor IDs submitted by a form.
        // Recheck approval and matching server-side.
        const tutor = await tx.tutor.findFirst({
          where: {
            userId: data.tutorId,
            status: "APPROVED",

            user: {
              role: "TUTOR",
              status: "ACTIVE",
            },
          },

          select: {
            userId: true,
            area: true,
            subjects: true,
          },
        });

        if (!tutor || !tutorMatches(tutor, request)) {
          return false;
        }

        // Claim the request before creating its contract.
        // This prevents two assignments for the same request.
        const claimed = await tx.tutorRequest.updateMany({
          where: {
            id: request.id,
            status: "OPEN",
          },

          data: {
            status: "ASSIGNED",
          },
        });

        if (claimed.count !== 1) {
          return false;
        }

        const contract = await tx.contract.create({
          data: {
            requestId: request.id,
            parentId: request.parentId,
            tutorId: tutor.userId,

            hourlyRate: new Prisma.Decimal(
              data.hourlyRate
            ),

            commissionPercent: new Prisma.Decimal(
              data.commissionPercent
            ),

            startDate: new Date(
              `${data.startDate}T00:00:00.000Z`
            ),

            status: "ACTIVE",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: admin.id,
            action: "CONTRACT_CREATED",
            entityType: "CONTRACT",
            entityId: contract.id,

            details: {
              requestId: request.id,
              tutorId: tutor.userId,
              hourlyRate: data.hourlyRate,
              commissionPercent: data.commissionPercent,
              startDate: data.startDate,
            },
          },
        });

        return true;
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
      redirect("/admin/requests?error=conflict");
    }

    throw error;
  }

  if (!assigned) {
    redirect("/admin/requests?error=unavailable");
  }

  revalidatePath("/admin/requests");
  revalidatePath("/admin/contracts");
  revalidatePath("/parent");
  revalidatePath("/parent/requests");
  revalidatePath("/parent/tutors");
  revalidatePath("/tutor/contracts");

  redirect("/admin/contracts?success=assigned");
}
''')


# ============================================================
# 15. ASSIGNMENT FORM
# ============================================================

write("src/components/AssignmentForm.tsx", r'''
"use client";

import { useState } from "react";
import { assignTutor } from "@/actions/contracts";
import SubmitButton from "@/components/SubmitButton";

type TutorOption = {
  id: string;
  name: string;
  area: string;
  hourlyRate: string;
};

export default function AssignmentForm({
  requestId,
  tutors,
  commission,
  currency,
  today,
}: {
  requestId: string;
  tutors: TutorOption[];
  commission: string;
  currency: string;
  today: string;
}) {
  const [selectedId, setSelectedId] = useState("");
  const [rate, setRate] = useState("");

  function chooseTutor(id: string) {
    setSelectedId(id);

    const selected = tutors.find(
      (tutor) => tutor.id === id
    );

    setRate(selected?.hourlyRate || "");
  }

  return (
    <form action={assignTutor} className="space-y-5">

      <input
        type="hidden"
        name="requestId"
        value={requestId}
      />

      <label>
        Select an approved tutor

        <select
          name="tutorId"
          value={selectedId}
          onChange={(event) =>
            chooseTutor(event.target.value)
          }
          required
        >
          <option value="" disabled>
            Choose a matching tutor
          </option>

          {tutors.map((tutor) => (
            <option
              key={tutor.id}
              value={tutor.id}
            >
              {tutor.name} — {tutor.area} — {currency} {tutor.hourlyRate}/hr
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-5 md:grid-cols-3">

        <label>
          Hourly rate ({currency})

          <input
            name="hourlyRate"
            type="number"
            min="0.01"
            max="999999999.99"
            step="0.01"
            value={rate}
            onChange={(event) =>
              setRate(event.target.value)
            }
            required
          />
        </label>

        <label>
          Commission (%)

          <input
            name="commissionPercent"
            type="number"
            defaultValue={commission}
            min="0"
            max="100"
            step="0.01"
            required
          />
        </label>

        <label>
          Start date

          <input
            name="startDate"
            type="date"
            defaultValue={today}
            required
          />
        </label>

      </div>

      <SubmitButton label="Assign tutor and create contract" />

    </form>
  );
}
''')


# ============================================================
# 16. ADMIN OPEN REQUESTS
# ============================================================

write("src/app/admin/requests/page.tsx", r'''
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";
import { tutorMatches } from "@/lib/tutor-matching";
import AssignmentForm from "@/components/AssignmentForm";

function currentDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIMEZONE || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value;

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");

  const params = await searchParams;

  const [requests, tutors, settings] =
    await Promise.all([

      db.tutorRequest.findMany({
        where: {
          status: "OPEN",
          parent: {
            user: {
              status: "ACTIVE",
            },
          },
        },

        include: {
          child: {
            select: {
              name: true,
              age: true,
              grade: true,
              parentId: true,
            },
          },

          parent: {
            select: {
              city: true,
              address: true,

              user: {
                select: {
                  name: true,
                  phone: true,
                  email: true,
                },
              },
            },
          },
        },

        orderBy: {
          createdAt: "asc",
        },
      }),

      db.tutor.findMany({
        where: {
          status: "APPROVED",

          user: {
            role: "TUTOR",
            status: "ACTIVE",
          },
        },

        select: {
          userId: true,
          area: true,
          subjects: true,
          hourlyRate: true,

          user: {
            select: {
              name: true,
            },
          },
        },

        orderBy: {
          user: {
            name: "asc",
          },
        },
      }),

      db.settings.findUnique({
        where: { id: 1 },
      }),

    ]);

  const commission =
    settings?.defaultCommissionPercent.toFixed(2)
    || "30.00";

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  const today = currentDate();

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">

      <div className="mb-7">
        <h1 className="text-3xl font-bold">
          Open tutor requests
        </h1>

        <p className="mt-2 text-slate-500">
          {requests.length} requests awaiting assignment
        </p>
      </div>

      {params.error && (
        <div className="alert-error mb-6">
          {params.error === "invalid"
            ? "Check the contract information."
            : params.error === "conflict"
              ? "The request was changed by another operation. Refresh and try again."
              : "Request or tutor unavailable. Check the tutor's approval and matching information."}
        </div>
      )}

      {requests.length === 0 && (
        <div className="card text-center">
          No open tutor requests.
        </div>
      )}

      <div className="space-y-7">

        {requests.map((request) => {
          const matches = tutors.filter(
            (tutor) =>
              request.child.parentId === request.parentId &&
              tutorMatches(tutor, request)
          );

          return (
            <article key={request.id} className="card">

              <div className="flex flex-wrap items-center justify-between gap-4">

                <div>
                  <h2 className="text-2xl font-bold">
                    {request.subject}
                  </h2>

                  <p className="mt-1 text-slate-500">
                    {request.child.name} · {request.child.grade}
                  </p>
                </div>

                <span className="badge bg-amber-100 text-amber-800">
                  OPEN
                </span>

              </div>

              <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 md:grid-cols-3">

                <div>
                  <p className="text-sm text-slate-500">
                    Parent
                  </p>

                  <p className="mt-1 font-semibold">
                    {request.parent.user.name}
                  </p>

                  <p className="mt-1 text-sm">
                    {request.parent.user.phone}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Location
                  </p>

                  <p className="mt-1 font-semibold">
                    {request.parent.city}
                  </p>

                  <p className="mt-1 text-sm">
                    {request.parent.address}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Preferred hourly budget
                  </p>

                  <p className="mt-1 font-semibold">
                    {currency} {request.budget.toFixed(2)}
                  </p>

                  <p className="mt-1 text-sm">
                    {request.mode}
                  </p>
                </div>

              </div>

              <div className="mt-5">

                <h3 className="font-semibold">
                  Preferred schedule
                </h3>

                <p className="mt-2 whitespace-pre-wrap text-slate-600">
                  {request.schedule}
                </p>

              </div>

              <div className="mt-7 border-t border-slate-200 pt-6">

                <h3 className="mb-5 text-lg font-bold">
                  Matching approved tutors ({matches.length})
                </h3>

                {matches.length === 0 ? (
                  <div className="rounded-xl bg-amber-50 p-4 text-amber-800">
                    No approved tutor matches this subject
                    {request.mode === "HOME"
                      ? " and area."
                      : "."}
                    {" "}Check the subject spelling,
                    tutor approval and service area.
                  </div>
                ) : (
                  <AssignmentForm
                    requestId={request.id}
                    tutors={matches.map((tutor) => ({
                      id: tutor.userId,
                      name: tutor.user.name,
                      area: tutor.area,
                      hourlyRate:
                        tutor.hourlyRate.toFixed(2),
                    }))}
                    commission={commission}
                    currency={currency}
                    today={today}
                  />
                )}

              </div>
            </article>
          );
        })}

      </div>
    </div>
  );
}
''')


# ============================================================
# 17. ADMIN CONTRACTS
# ============================================================

write("src/app/admin/contracts/page.tsx", r'''
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";

export default async function AdminContractsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string }>;
}) {
  await requireRole("ADMIN");

  const params = await searchParams;

  const contracts = await db.contract.findMany({
    orderBy: {
      createdAt: "desc",
    },

    include: {
      request: {
        select: {
          subject: true,
          schedule: true,
          mode: true,

          child: {
            select: {
              name: true,
              grade: true,
            },
          },
        },
      },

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
    },
  });

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">

      <h1 className="text-3xl font-bold">
        Contracts
      </h1>

      <p className="mb-7 mt-2 text-slate-500">
        {contracts.length} contracts
      </p>

      {params.success && (
        <div className="alert-success mb-6">
          Tutor assigned and contract created successfully.
        </div>
      )}

      {contracts.length === 0 && (
        <div className="card text-center">
          No contracts have been created yet.
        </div>
      )}

      <div className="space-y-6">

        {contracts.map((contract) => {
          const adminShare = contract.hourlyRate
            .mul(contract.commissionPercent)
            .div(100)
            .toDecimalPlaces(2);

          const tutorShare = contract.hourlyRate
            .minus(adminShare);

          return (
            <article key={contract.id} className="card">

              <div className="flex flex-wrap items-center justify-between gap-3">

                <div>
                  <h2 className="text-xl font-bold">
                    {contract.request.subject}
                  </h2>

                  <p className="mt-2 text-slate-500">
                    {contract.request.child.name}
                    {" · "}
                    {contract.request.child.grade}
                  </p>
                </div>

                <span className="badge bg-teal-100 text-teal-800">
                  {contract.status}
                </span>

              </div>

              <div className="mt-6 grid gap-5 md:grid-cols-3">

                <div>
                  <p className="text-sm text-slate-500">
                    Parent
                  </p>

                  <p className="mt-1 font-semibold">
                    {contract.parent.user.name}
                  </p>

                  <p className="mt-1 text-sm">
                    {contract.parent.user.phone}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Tutor
                  </p>

                  <p className="mt-1 font-semibold">
                    {contract.tutor.user.name}
                  </p>

                  <p className="mt-1 text-sm">
                    {contract.tutor.user.phone}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Start date
                  </p>

                  <p className="mt-1 font-semibold">
                    {contract.startDate.toISOString().slice(0, 10)}
                  </p>

                  <p className="mt-1 text-sm">
                    {contract.request.mode}
                  </p>
                </div>

              </div>

              <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 md:grid-cols-4">

                <div>
                  <p className="text-sm text-slate-500">
                    Hourly rate
                  </p>

                  <p className="mt-2 font-bold">
                    {currency} {contract.hourlyRate.toFixed(2)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Commission
                  </p>

                  <p className="mt-2 font-bold">
                    {contract.commissionPercent.toFixed(2)}%
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Tutor per hour
                  </p>

                  <p className="mt-2 font-bold text-teal-700">
                    {currency} {tutorShare.toFixed(2)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Admin per hour
                  </p>

                  <p className="mt-2 font-bold text-blue-700">
                    {currency} {adminShare.toFixed(2)}
                  </p>
                </div>

              </div>

              <p className="mt-5 whitespace-pre-wrap text-sm text-slate-600">
                {contract.request.schedule}
              </p>

            </article>
          );
        })}

      </div>
    </div>
  );
}
''')


# ============================================================
# 18. TUTOR CONTRACTS PAGE
# ============================================================

write("src/app/tutor/contracts/page.tsx", r'''
import Link from "next/link";
import { requireRole } from "@/lib/access";
import { db } from "@/lib/db";

export default async function TutorContractsPage() {
  const user = await requireRole("TUTOR");

  const contracts = await db.contract.findMany({
    where: {
      tutorId: user.id,
      status: "ACTIVE",

      tutor: {
        status: "APPROVED",
      },
    },

    select: {
      id: true,
      startDate: true,
      hourlyRate: true,
      commissionPercent: true,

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

    orderBy: {
      createdAt: "desc",
    },
  });

  const currency =
    process.env.DEFAULT_CURRENCY || "USD";

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">

      <Link
        href="/tutor"
        className="font-semibold text-teal-700"
      >
        ← Dashboard
      </Link>

      <h1 className="mb-7 mt-5 text-3xl font-bold">
        My contracts
      </h1>

      {contracts.length === 0 && (
        <section className="card text-center">
          You don't have any active contracts yet.
        </section>
      )}

      <div className="space-y-6">
        {contracts.map((contract) => {
          const fee = contract.hourlyRate
            .mul(contract.commissionPercent)
            .div(100)
            .toDecimalPlaces(2);

          const earnings = contract.hourlyRate.minus(fee);

          return (
            <article key={contract.id} className="card">

              <div className="flex flex-wrap items-center justify-between gap-3">

                <div>
                  <h2 className="text-xl font-bold">
                    {contract.request.subject}
                  </h2>

                  <p className="mt-2 text-slate-500">
                    {contract.request.child.name}
                    {" · "}
                    {contract.request.child.grade}
                  </p>
                </div>

                <span className="badge bg-emerald-100 text-emerald-800">
                  ACTIVE
                </span>
              </div>

              <div className="mt-6 grid gap-5 rounded-xl bg-slate-50 p-5 md:grid-cols-3">

                <div>
                  <p className="text-sm text-slate-500">
                    Teaching mode
                  </p>

                  <p className="mt-2 font-semibold">
                    {contract.request.mode}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Start date
                  </p>

                  <p className="mt-2 font-semibold">
                    {contract.startDate.toISOString().slice(0, 10)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    Estimated earnings per hour
                  </p>

                  <p className="mt-2 font-bold text-teal-700">
                    {currency} {earnings.toFixed(2)}
                  </p>
                </div>

              </div>

              <p className="mt-5 whitespace-pre-wrap text-slate-600">
                {contract.request.schedule}
              </p>

            </article>
          );
        })}
      </div>
    </div>
  );
}
''')


# ============================================================
# 19. UPDATED HEADER
# ============================================================

write("src/components/Header.tsx", r'''
import Link from "next/link";
import { currentUser } from "@/lib/access";
import { logout } from "@/actions/auth";

export default async function Header() {
  const user = await currentUser();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">

        <Link
          href="/"
          className="flex items-center gap-2"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-xl font-bold text-white">
            T
          </span>

          <span className="text-xl font-bold tracking-tight">
            Tutor<span className="text-teal-700">Connect</span>
          </span>
        </Link>

        <nav className="flex flex-wrap items-center gap-4 text-sm">

          {user ? (
            <>
              <Link
                href="/dashboard"
                className="font-semibold text-teal-700"
              >
                Dashboard
              </Link>

              {user.role === "PARENT" && (
                <Link
                  href="/parent/children"
                  className="font-medium"
                >
                  My children
                </Link>
              )}

              {user.role === "TUTOR" && (
                <Link
                  href="/tutor/contracts"
                  className="font-medium"
                >
                  My contracts
                </Link>
              )}

              {user.role === "ADMIN" && (
                <Link
                  href="/admin/requests"
                  className="font-medium"
                >
                  Requests
                </Link>
              )}

              <form action={logout}>
                <button className="btn btn-secondary">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="font-medium">
                Sign in
              </Link>

              <Link
                href="/register/tutor"
                className="font-semibold text-teal-700"
              >
                Become a tutor
              </Link>

              <Link
                href="/register/parent"
                className="btn"
              >
                Find a tutor
              </Link>
            </>
          )}

        </nav>
      </div>
    </header>
  );
}
''')


# ============================================================
# 20. UPDATED HOMEPAGE
# ============================================================

write("src/app/page.tsx", r'''
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-8">

      <section className="hero grid items-center gap-10 rounded-3xl px-7 py-14 text-white md:grid-cols-2 md:px-16 md:py-24">

        <div>
          <span className="inline-block rounded-full bg-white/15 px-4 py-2 text-sm">
            Personalized education, made simple
          </span>

          <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight md:text-6xl">
            Find the right tutor for your child.
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-8 text-teal-50">
            Connect with reviewed tutors for personalized
            home and online lessons.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">

            <Link
              href="/register/parent"
              className="rounded-xl bg-white px-6 py-4 font-semibold text-teal-800 hover:bg-teal-50"
            >
              Find a tutor →
            </Link>

            <Link
              href="/register/tutor"
              className="rounded-xl border border-white/50 px-6 py-4 font-semibold hover:bg-white/10"
            >
              Become a tutor
            </Link>

          </div>
        </div>

        <div className="rounded-3xl bg-white/10 p-5">
          <div className="rounded-2xl bg-white p-7 text-slate-800">

            <h2 className="text-2xl font-bold">
              How it works
            </h2>

            <div className="mt-7 space-y-6">
              {[
                [
                  "01",
                  "Create a parent account",
                  "Add your children's learning profiles.",
                ],
                [
                  "02",
                  "Request a tutor",
                  "Choose the subject, schedule and budget.",
                ],
                [
                  "03",
                  "Meet your tutor",
                  "Our team assigns an approved tutor.",
                ],
              ].map(([number, title, description]) => (
                <div
                  key={number}
                  className="flex items-start gap-4"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 font-bold text-teal-700">
                    {number}
                  </div>

                  <div>
                    <p className="font-semibold">
                      {title}
                    </p>

                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <Link
              href="/register/parent"
              className="btn mt-8 w-full"
            >
              Register as a parent
            </Link>

          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-5 md:grid-cols-3">

        {[
          [
            "Reviewed tutors",
            "Our administrators review tutor qualifications before approval.",
          ],
          [
            "Flexible learning",
            "Request home or online lessons according to your schedule.",
          ],
          [
            "One family dashboard",
            "Manage multiple children and tutoring requests in one account.",
          ],
        ].map(([title, description]) => (
          <article key={title} className="card">

            <h3 className="text-lg font-bold">
              {title}
            </h3>

            <p className="mt-3 leading-7 text-slate-500">
              {description}
            </p>

          </article>
        ))}

      </section>
    </div>
  );
}
''')


# ============================================================
# 21. UPDATED LOGIN PAGE
# ============================================================

write("src/app/login/page.tsx", r'''
import Link from "next/link";
import { login } from "@/actions/auth";
import SubmitButton from "@/components/SubmitButton";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    registered?: string;
    parentRegistered?: string;
  }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <div className="card">

        <div className="mb-7 text-center">
          <h1 className="text-3xl font-bold">
            Welcome back
          </h1>

          <p className="mt-2 text-slate-500">
            Sign in to your TutorConnect account.
          </p>
        </div>

        {params.error && (
          <div className="alert-error mb-5 text-sm">
            Incorrect credentials or unavailable account.
          </div>
        )}

        {params.registered && (
          <div className="alert-success mb-5 text-sm">
            Tutor registration successful.
            Sign in to check your application.
          </div>
        )}

        {params.parentRegistered && (
          <div className="alert-success mb-5 text-sm">
            Parent registration successful.
            Sign in to add your children.
          </div>
        )}

        <form action={login} className="space-y-5">

          <label>
            Email address

            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>

          <label>
            Password

            <input
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Your password"
              maxLength={72}
              required
            />
          </label>

          <SubmitButton label="Sign in" />

        </form>

        <div className="mt-7 border-t border-slate-200 pt-6">

          <p className="mb-4 text-center text-sm text-slate-500">
            Don't have an account?
          </p>

          <div className="grid gap-3">

            <Link
              href="/register/parent"
              className="btn"
            >
              Register as a parent
            </Link>

            <Link
              href="/register/tutor"
              className="btn btn-secondary"
            >
              Register as a tutor
            </Link>

          </div>
        </div>

      </div>
    </div>
  );
}
''')


# ============================================================
# 22. STEP 2 DOCUMENTATION
# ============================================================

write("STEP2_README.md", r'''
# TutorConnect - Step 2

## New functionality

- Parent registration
- Parent dashboard
- Child creation and editing
- Tutor requests
- Request status tracking
- Parent assigned tutor information
- Admin parent management
- Approved tutor matching
- Tutor assignment
- Contract creation
- Tutor contract list

## Starting the website

Ensure local PostgreSQL is running.

    npm run typecheck
    npm run dev

## Parent pages

/register/parent
/parent
/parent/children
/parent/requests
/parent/requests/new
/parent/tutors

## Admin pages

/admin
/admin/parents
/admin/requests
/admin/contracts

## Tutor pages

/tutor
/tutor/contracts

## Matching rules

Subject names are compared without case sensitivity.

For example, Mathematics matches mathematics.

Home tutoring requires a matching tutor service area
against the parent's city or address.

Online requests match by subject without a location
restriction. The existing tutor schema has no separate
online availability field.

Only active and approved tutors are eligible.

## Contract rules

- One contract per request.
- Contract creation and request assignment are atomic.
- Commission defaults to the platform setting.
- Admin can customize rate and commission at assignment.
- Money is handled using Prisma Decimal.
- Hourly share previews are not paid earnings.

## Testing workflow

1. Register a tutor.
2. Approve the tutor as admin.
3. Register a parent.
4. Add a child.
5. Submit a matching tutor request.
6. Sign in as administrator.
7. Assign the tutor.
8. Verify that the contract appears.
9. Confirm the parent can see the assigned tutor.
10. Confirm the tutor can see their contract.
11. Verify a second parent cannot see the first
    parent's children, requests or contracts.

## Current limitations

Contract completion and rating are not implemented yet.

Session logging and financial settlement are later steps.

Use dummy personal information during local testing.
''')


# ============================================================
# 23. BACK UP AND INSTALL FILES
# ============================================================

print("Preparing", len(pending_files), "project files...")
print()

new_files = []
modified_files = []

for filename in pending_files:
    destination = ROOT / filename

    if destination.exists():
        backup_path = BACKUP / filename
        backup_path.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        shutil.copy2(destination, backup_path)
        modified_files.append(filename)

    else:
        new_files.append(filename)


manifest = {
    "updated": timestamp,
    "replaced_files": modified_files,
    "new_files": new_files,
}

(BACKUP / "manifest.json").write_text(
    json.dumps(manifest, indent=2),
    encoding="utf-8"
)


try:
    for filename, content in pending_files.items():
        destination = ROOT / filename

        destination.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        destination.write_text(
            content,
            encoding="utf-8"
        )

        if filename in modified_files:
            print("[UPDATED]", filename)
        else:
            print("[CREATED]", filename)

except Exception:
    print()
    print("Update failed. Restoring existing files...")

    for filename in modified_files:
        shutil.copy2(
            BACKUP / filename,
            ROOT / filename
        )

    for filename in new_files:
        destination = ROOT / filename
        if destination.exists():
            destination.unlink()

    raise


print()
print("=" * 55)
print("        STEP 2 SOURCE UPDATE INSTALLED")
print("=" * 55)
print()
print("Files created:", len(new_files))
print("Files updated:", len(modified_files))
print()
print("Existing database: NOT MODIFIED")
print("Existing .env: NOT MODIFIED")
print("Existing uploaded documents: NOT MODIFIED")
print("Existing accounts: NOT MODIFIED")
print()
print("Source backup:")
print(BACKUP)
print()
print("Run these commands next:")
print()
print("    npm run typecheck")
print("    npm run dev")
print()
print("Parent registration:")
print("http://localhost:3000/register/parent")
print()
print("Admin requests:")
print("http://localhost:3000/admin/requests")
print()
print("Local testing is still required.")
print("=" * 55)