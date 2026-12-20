import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";

const prisma = new PrismaClient();

async function main() {
  const config = z.object({
    ADMIN_NAME: z.string().trim().min(2).max(100),
    ADMIN_EMAIL: z.string().trim().email(),
    ADMIN_PASSWORD: z.string().min(12).max(72),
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
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
