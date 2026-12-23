"use server";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/access";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const bodySchema = z.string().trim().min(1).max(4000);

export async function canMessage(userId: string, otherId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true, status: true } });
  const other = await db.user.findUnique({ where: { id: otherId }, select: { role: true, status: true } });
  if (!user || !other || otherId === userId || user.status !== "ACTIVE" || other.status !== "ACTIVE") return false;
  if (user.role === "ADMIN") return true;
  if (other.role === "ADMIN") return false;
  if (user.role === other.role) return false;
  const contract = await db.contract.findFirst({
    where: {
      OR: [
        { parentId: userId, tutorId: otherId },
        { parentId: otherId, tutorId: userId },
      ],
    }, select: { id: true },
  });
  return Boolean(contract);
}

export async function startConversation(formData: FormData) {
  const user = await requireUser();
  const otherId = String(formData.get("userId") || "");
  if (!(await canMessage(user.id, otherId))) redirect("/messages?error=unavailable");
  const [firstUserId, secondUserId] = [user.id, otherId].sort();
  const conversation = await db.conversation.upsert({
    where: { pairKey: `${firstUserId}:${secondUserId}` },
    create: { pairKey: `${firstUserId}:${secondUserId}`, firstUserId, secondUserId },
    update: {},
    select: { id: true },
  });
  redirect(`/messages/${conversation.id}`);
}

export type ChatMessage = { id: string; body: string; senderId: string; senderName: string; createdAt: string; readAt: string | null };

export async function fetchChatMessages(conversationId: string): Promise<ChatMessage[]> {
  const user = await requireUser();
  const conversation = await db.conversation.findFirst({
    where: { id: conversationId, OR: [{ firstUserId: user.id }, { secondUserId: user.id }] },
    select: { id: true },
  });
  if (!conversation) return [];
  await db.message.updateMany({ where: { conversationId, senderId: { not: user.id }, readAt: null }, data: { readAt: new Date() } });
  return db.message.findMany({
    where: { conversationId }, orderBy: { createdAt: "asc" }, take: 300,
    select: { id: true, body: true, senderId: true, createdAt: true, readAt: true, sender: { select: { name: true } } },
  }).then((messages) => messages.map((message) => ({ ...message, senderName: message.sender.name, createdAt: message.createdAt.toISOString(), readAt: message.readAt?.toISOString() ?? null })));
}

export async function sendChatMessage(conversationId: string, rawBody: string) {
  const user = await requireUser();
  const parsed = bodySchema.safeParse(rawBody);
  if (!parsed.success) return { ok: false as const, error: "Write a message up to 4,000 characters." };
  const conversation = await db.conversation.findFirst({
    where: { id: conversationId, OR: [{ firstUserId: user.id }, { secondUserId: user.id }] },
    select: { id: true },
  });
  if (!conversation) return { ok: false as const, error: "Conversation unavailable." };
  await db.message.create({ data: { conversationId, senderId: user.id, body: parsed.data } });
  await db.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
  revalidatePath("/messages");
  return { ok: true as const };
}
