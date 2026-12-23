import { notFound } from "next/navigation";
import { requireUser } from "@/lib/access";
import { db } from "@/lib/db";
import ConversationWorkspace from "@/components/ConversationWorkspace";

export default async function ConversationPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const user = await requireUser();
  const { conversationId } = await params;
  const conversation = await db.conversation.findFirst({
    where: { id: conversationId, OR: [{ firstUserId: user.id }, { secondUserId: user.id }] },
    include: { firstUser: { select: { id: true, name: true, role: true } }, secondUser: { select: { id: true, name: true, role: true } } },
  });
  if (!conversation) notFound();
  const peer = conversation.firstUserId === user.id ? conversation.secondUser : conversation.firstUser;
  await db.message.updateMany({
    where: { conversationId, senderId: { not: user.id }, readAt: null },
    data: { readAt: new Date() },
  });
  const [storedMessages, conversations] = await Promise.all([
    db.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
      take: 300,
      select: { id: true, body: true, senderId: true, createdAt: true, readAt: true, sender: { select: { name: true } } },
    }),
    db.conversation.findMany({
      where: { OR: [{ firstUserId: user.id }, { secondUserId: user.id }] },
      orderBy: { updatedAt: "desc" },
      include: {
        firstUser: { select: { id: true, name: true, role: true } },
        secondUser: { select: { id: true, name: true, role: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true, senderId: true, createdAt: true } },
      },
    }),
  ]);
  const unreadCounts = await Promise.all(conversations.map((item) => db.message.count({
    where: { conversationId: item.id, senderId: { not: user.id }, readAt: null },
  })));
  const sidebarConversations = conversations.map((item, index) => {
    const other = item.firstUserId === user.id ? item.secondUser : item.firstUser;
    const lastMessage = item.messages[0];
    return {
      id: item.id,
      peerName: other.name,
      peerRole: other.role.toLowerCase(),
      preview: lastMessage ? `${lastMessage.senderId === user.id ? "You: " : ""}${lastMessage.body}` : "",
      updatedAt: lastMessage?.createdAt.toISOString() ?? null,
      unreadCount: unreadCounts[index],
    };
  });
  const messages = storedMessages.map((message) => ({
    id: message.id,
    body: message.body,
    senderId: message.senderId,
    senderName: message.sender.name,
    createdAt: message.createdAt.toISOString(),
    readAt: message.readAt?.toISOString() ?? null,
  }));
  return <ConversationWorkspace conversations={sidebarConversations} activeId={conversationId} currentUserId={user.id} peerName={peer.name} peerRole={peer.role.toLowerCase()} initialMessages={messages} />;
}
