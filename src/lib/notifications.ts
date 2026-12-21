import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { Role } from "@prisma/client";

export type NotificationHref =
  | "/admin?status=PENDING"
  | "/admin/contracts"
  | "/admin/requests"
  | "/admin/sessions"
  | "/admin/tutors"
  | "/parent/requests"
  | "/parent/sessions"
  | "/parent/tutors"
  | "/tutor"
  | "/tutor/contracts"
  | "/tutor/logs"
  | "/tutor/logs?status=SUBMITTED";

export type NotificationItem = {
  key: string;
  label: string;
  message?: string;
  count: number;
  href: NotificationHref;
  notificationId?: string;
  createdAt?: Date;
  readAt?: Date | null;
  profilePicture?: string | null;
};

export async function getNotificationState(
  userId: string,
  role: Role
) {
  let notifications: NotificationItem[];

  if (role === "ADMIN") {
    const [
      pendingTutors,
      openRequests,
      submittedSessions,
      activeContracts,
      approvedTutors,
    ] =
      await Promise.all([
        db.tutor.count({ where: { status: "PENDING" } }),
        db.tutorRequest.count({ where: { status: "OPEN" } }),
        db.sessionLog.count({ where: { status: "SUBMITTED" } }),
        db.contract.count({ where: { status: "ACTIVE" } }),
        db.tutor.count({ where: { status: "APPROVED" } }),
      ]);

    notifications = [
      {
        key: "pending-tutors",
        label: "Tutor applications awaiting review",
        count: pendingTutors,
        href: "/admin?status=PENDING",
      },
      {
        key: "open-requests-admin",
        label: "Open tutor requests",
        count: openRequests,
        href: "/admin/requests",
      },
      {
        key: "submitted-sessions",
        label: "Session submissions awaiting review",
        count: submittedSessions,
        href: "/admin/sessions",
      },
      {
        key: "active-contracts-admin",
        label: "Active contracts",
        count: activeContracts,
        href: "/admin/contracts",
      },
      {
        key: "approved-tutors-admin",
        label: "Approved tutors",
        count: approvedTutors,
        href: "/admin/tutors",
      },
    ];
  } else if (role === "PARENT") {
    const records = await db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    notifications = records.map((record) => ({
      key: `notification-${record.id}`,
      label: record.title,
      message: record.message,
      count: 1,
      href: record.href as NotificationHref,
      notificationId: record.id,
      createdAt: record.createdAt,
      readAt: record.readAt,
      profilePicture: record.profilePicture,
    }));
  } else {
    const [
      tutor,
      activeContracts,
      submittedSessions,
      reviewedSessions,
      terminatedContracts,
    ] =
      await Promise.all([
        db.tutor.findUnique({
          where: { userId },
          select: { status: true },
        }),
        db.contract.count({
          where: { tutorId: userId, status: "ACTIVE" },
        }),
        db.sessionLog.count({
          where: {
            status: "SUBMITTED",
            contract: { tutorId: userId },
          },
        }),
        db.sessionLog.count({
          where: {
            status: { in: ["APPROVED", "DISPUTED", "REJECTED"] },
            contract: { tutorId: userId },
          },
        }),
        db.contract.count({
          where: { tutorId: userId, status: "CANCELLED" },
        }),
      ]);

    notifications = [
      {
        key: "tutor-status",
        label:
          tutor?.status === "PENDING"
            ? "Tutor application is pending review"
            : tutor?.status === "APPROVED"
              ? "Tutor application is approved"
              : "Tutor application needs attention",
        count:
          tutor?.status === "PENDING" || tutor?.status === "REJECTED"
            ? 1
            : 0,
        href: "/tutor",
      },
      {
        key: "active-contracts-tutor",
        label: "Active contracts",
        count: activeContracts,
        href: "/tutor/contracts",
      },
      {
        key: "submitted-sessions-tutor",
        label: "Session submissions awaiting review",
        count: submittedSessions,
        href: "/tutor/logs?status=SUBMITTED",
      },
      {
        key: "reviewed-sessions-tutor",
        label: "Session decisions",
        count: reviewedSessions,
        href: "/tutor/logs",
      },
      {
        key: "terminated-contracts-tutor",
        label: "Terminated contracts",
        count: terminatedContracts,
        href: "/tutor/contracts",
      },
    ];
  }

  const cookieStore = await cookies();
  const readCookie = cookieStore
    .get(`notifications_read_${userId}`)
    ?.value;

  let readBaselines: Record<string, number> = {};

  if (readCookie) {
    try {
      readBaselines = JSON.parse(readCookie);
    } catch {
      readBaselines = {};
    }
  }

  const items = notifications.map((item) => {
    if (item.notificationId) {
      return {
        ...item,
        unreadCount: item.readAt ? 0 : 1,
      };
    }

    const baseline = readBaselines[item.key] || 0;
    const unreadCount = item.count < baseline
      ? 0
      : Math.max(0, item.count - baseline);

    return {
      ...item,
      unreadCount,
    };
  });

  return {
    notifications: items,
    unreadNotifications: items.filter(
      (item) => item.unreadCount > 0
    ),
    notificationCount: items.reduce(
      (total, item) => total + item.unreadCount,
      0
    ),
  };
}

export async function createParentNotification({
  parentId,
  type,
  title,
  message,
  href,
  profilePicture,
}: {
  parentId: string;
  type: string;
  title: string;
  message: string;
  href: NotificationHref;
  profilePicture?: string | null;
}) {
  await db.notification.create({
    data: {
      userId: parentId,
      type,
      title,
      message,
      href,
      profilePicture,
    },
  });

  revalidatePath("/notifications");
  revalidatePath("/parent");

  await sendTelegramParentMessage(
    parentId,
    `${title}\n${message}${profilePicture
      ? `\nProfile picture: ${process.env.AUTH_URL || ""}/api/tutor/profile-picture/${profilePicture}`
      : ""}`
  );
}

export async function sendTelegramParentMessage(
  parentId: string,
  text: string
) {
  const parent = await db.parent.findUnique({
    where: { userId: parentId },
    select: {
      telegramChatId: true,
      reportChannel: true,
    },
  });

  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (
    !token ||
    !parent?.telegramChatId ||
    parent.reportChannel !== "TELEGRAM"
  ) {
    return false;
  }

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: parent.telegramChatId,
          text,
        }),
      }
    );

    return response.ok;
  } catch (error) {
    console.error(
      "Telegram parent notification failed.",
      error
    );
    return false;
  }
}
