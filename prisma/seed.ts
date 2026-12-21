import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";

const prisma = new PrismaClient();

async function main() {
  const config = z.object({
    ADMIN_NAME: z.string().trim().min(2).max(100),
    ADMIN_EMAIL: z.string().trim().email(),
    ADMIN_PASSWORD: z.string().min(3).max(72),
    ADMIN_PHONE: z.string().min(7).max(25),
  }).parse(process.env);

  if (
    config.ADMIN_PASSWORD === "CHANGE_ADMIN_PASSWORD" ||
    Buffer.byteLength(config.ADMIN_PASSWORD, "utf8") > 72
  ) {
    throw new Error("Please configure a valid admin password.");
  }

  const email = config.ADMIN_EMAIL.toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (existing && existing.role !== "ADMIN") {
    throw new Error("Admin email belongs to a non-admin user.");
  }

  if (!existing) {
    const passwordHash = await bcrypt.hash(
      config.ADMIN_PASSWORD,
      12
    );

    await prisma.user.create({
      data: {
        name: config.ADMIN_NAME,
        email,
        phone: config.ADMIN_PHONE,
        passwordHash,
        role: "ADMIN",
      },
    });

    console.log("Admin account created:", email);
  } else {
    console.log("Admin account already exists.");
  }

  await prisma.settings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      defaultCommissionPercent: "30.00",
    },
  });

  console.log("Platform settings initialized.");

  const testPasswordHash = await bcrypt.hash("123", 12);
  const testRatings = [5, 4, 3, 2, 1];

  for (let index = 1; index <= 5; index++) {
    const parentEmail = `parent${index}@example.com`;

    const parentUser = await prisma.user.upsert({
      where: { email: parentEmail },
      update: {
        name: `Parent ${index}`,
        phone: `+251900000${index}`,
        passwordHash: testPasswordHash,
        role: "PARENT",
        status: "ACTIVE",
      },
      create: {
        name: `Parent ${index}`,
        email: parentEmail,
        phone: `+251900000${index}`,
        passwordHash: testPasswordHash,
        role: "PARENT",
        status: "ACTIVE",
      },
    });

    await prisma.parent.upsert({
      where: { userId: parentUser.id },
      update: {
        address: `Test address ${index}`,
        city: "Addis Ababa",
      },
      create: {
        user: {
          connect: { email: parentEmail },
        },
        address: `Test address ${index}`,
        city: "Addis Ababa",
      },
    });

    const tutorEmail = `tutor${index}@example.com`;

    const tutorUser = await prisma.user.upsert({
      where: { email: tutorEmail },
      update: {
        name: `Tutor ${index}`,
        phone: `+251910000${index}`,
        passwordHash: testPasswordHash,
        role: "TUTOR",
        status: "ACTIVE",
      },
      create: {
        name: `Tutor ${index}`,
        email: tutorEmail,
        phone: `+251910000${index}`,
        passwordHash: testPasswordHash,
        role: "TUTOR",
        status: "ACTIVE",
      },
    });

    await prisma.tutor.upsert({
      where: { userId: tutorUser.id },
      update: {
        bio: `Experienced tutor ${index} available for personalized lessons.`,
        subjects: ["Mathematics", "English"],
        area: "Addis Ababa",
        hourlyRate: "25.00",
        status: "APPROVED",
      },
      create: {
        user: {
          connect: { email: tutorEmail },
        },
        bio: `Experienced tutor ${index} available for personalized lessons.`,
        subjects: ["Mathematics", "English"],
        area: "Addis Ababa",
        hourlyRate: "25.00",
        status: "APPROVED",
      },
    });

    const childName = `Child ${index}`;
    let child = await prisma.child.findFirst({
      where: {
        parentId: parentUser.id,
        name: childName,
      },
    });

    if (!child) {
      child = await prisma.child.create({
        data: {
          parentId: parentUser.id,
          name: childName,
          age: 8 + index,
          grade: `Grade ${index + 2}`,
          school: `Test School ${index}`,
          notes: "Test child profile created by the seed.",
        },
      });
    }

    let request = await prisma.tutorRequest.findFirst({
      where: {
        parentId: parentUser.id,
        childId: child.id,
        subject: "Mathematics",
      },
    });

    if (!request) {
      request = await prisma.tutorRequest.create({
        data: {
          parentId: parentUser.id,
          childId: child.id,
          subject: "Mathematics",
          mode: "HOME",
          schedule: "Monday and Wednesday, 4:00 PM - 6:00 PM",
          budget: "30.00",
          status: "ASSIGNED",
        },
      });
    }

    let contract = await prisma.contract.findUnique({
      where: { requestId: request.id },
    });

    if (!contract) {
      contract = await prisma.contract.create({
        data: {
          requestId: request.id,
          parentId: parentUser.id,
          tutorId: tutorUser.id,
          hourlyRate: "25.00",
          commissionPercent: "30.00",
          startDate: new Date("2026-12-01T00:00:00.000Z"),
          endDate: new Date("2026-12-21T00:00:00.000Z"),
          status: "CANCELLED",
        },
      });
    } else {
      contract = await prisma.contract.update({
        where: { id: contract.id },
        data: {
          tutorId: tutorUser.id,
          hourlyRate: "25.00",
          commissionPercent: "30.00",
          startDate: new Date("2026-12-01T00:00:00.000Z"),
          endDate: new Date("2026-12-21T00:00:00.000Z"),
          status: "CANCELLED",
        },
      });
    }

    await prisma.tutorRequest.update({
      where: { id: request.id },
      data: { status: "CLOSED" },
    });

    const sessionDetails = [
      { date: "2026-12-02", hours: "1.00", lesson: "Fractions and percentages" },
      { date: "2026-12-05", hours: "1.50", lesson: "Algebraic expressions" },
      { date: "2026-12-09", hours: "2.00", lesson: "Linear equations" },
      { date: "2026-12-12", hours: "1.00", lesson: "Geometry and angles" },
    ];

    for (const session of sessionDetails) {
      const sessionDate = new Date(
        `${session.date}T00:00:00.000Z`
      );

      const existingSession = await prisma.sessionLog.findFirst({
        where: {
          contractId: contract.id,
          date: sessionDate,
        },
      });

      if (!existingSession) {
        const hours = Number(session.hours);
        const billedAmount = (hours * 25).toFixed(2);
        const tutorAmount = (hours * 17.5).toFixed(2);
        const adminAmount = (hours * 7.5).toFixed(2);

        await prisma.sessionLog.create({
          data: {
            contractId: contract.id,
            date: sessionDate,
            hours: session.hours,
            lessonTaught: session.lesson,
            extraNotes: "Test session created by the seed.",
            status: "APPROVED",
            approvalNote: "Session verified by the administrator.",
            approvedAt: new Date("2026-12-21T10:00:00.000Z"),
            rateSnapshot: "25.00",
            commissionSnapshot: "30.00",
            billedAmount,
            tutorAmount,
            adminAmount,
          },
        });
      }
    }

    const stars = testRatings[index - 1];

    await prisma.rating.upsert({
      where: { contractId: contract.id },
      update: {
        stars,
        comment: `Test rating ${stars} from Parent ${index}.`,
      },
      create: {
        contractId: contract.id,
        parentId: parentUser.id,
        tutorId: tutorUser.id,
        stars,
        comment: `Test rating ${stars} from Parent ${index}.`,
      },
    });

    const tutorRatings = await prisma.rating.findMany({
      where: { tutorId: tutorUser.id },
      select: { stars: true },
    });

    const ratingCount = tutorRatings.length;
    const ratingAverage = tutorRatings.reduce(
      (total, rating) => total + rating.stars,
      0
    ) / ratingCount;

    await prisma.tutor.update({
      where: { userId: tutorUser.id },
      data: {
        ratingCount,
        ratingAverage: ratingAverage.toFixed(2),
      },
    });

    console.log("Test accounts created:", parentEmail, tutorEmail);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
