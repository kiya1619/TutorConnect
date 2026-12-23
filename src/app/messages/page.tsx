import { requireUser } from "@/lib/access";
import { db } from "@/lib/db";
import MessagesInbox from "@/components/MessagesInbox";

export default async function MessagesPage() {
  const user = await requireUser();
  const conversations = await db.conversation.findMany({
    where: { OR: [{ firstUserId: user.id }, { secondUserId: user.id }] },
    orderBy: { updatedAt: "desc" },
    include: {
      firstUser: { select: { id: true, name: true, role: true } },
      secondUser: { select: { id: true, name: true, role: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true, senderId: true, createdAt: true } },
    },
  });

  let contacts: { id: string; name: string; role: string }[] = [];
  if (user.role === "ADMIN") {
    contacts = await db.user.findMany({
      where: { id: { not: user.id }, status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, role: true },
    });
  } else if (user.role === "PARENT") {
    const contracts = await db.contract.findMany({
      where: { parentId: user.id },
      include: { tutor: { include: { user: { select: { id: true, name: true, role: true, status: true } } } } },
    });
    contacts = contracts.map((contract) => contract.tutor.user)
      .filter((contact) => contact.status === "ACTIVE")
      .filter((contact, index, all) => all.findIndex((other) => other.id === contact.id) === index);
  } else {
    const contracts = await db.contract.findMany({
      where: { tutorId: user.id },
      include: { parent: { include: { user: { select: { id: true, name: true, role: true, status: true } } } } },
    });
    contacts = contracts.map((contract) => contract.parent.user)
      .filter((contact) => contact.status === "ACTIVE")
      .filter((contact, index, all) => all.findIndex((other) => other.id === contact.id) === index);
  }

  const unreadCounts = await Promise.all(conversations.map((conversation) => db.message.count({
    where: { conversationId: conversation.id, senderId: { not: user.id }, readAt: null },
  })));
  const conversationItems = conversations.map((conversation, index) => {
    const peer = conversation.firstUserId === user.id ? conversation.secondUser : conversation.firstUser;
    const lastMessage = conversation.messages[0];
    return {
      id: conversation.id,
      peerId: peer.id,
      peerName: peer.name,
      peerRole: peer.role.toLowerCase(),
      preview: lastMessage ? `${lastMessage.senderId === user.id ? "You: " : ""}${lastMessage.body}` : "",
      updatedAt: lastMessage?.createdAt.toISOString() ?? null,
      unreadCount: unreadCounts[index],
    };
  });

  return <MessagesInbox conversations={conversationItems} contacts={contacts.map((contact) => ({ id: contact.id, name: contact.name, role: contact.role }))} role={user.role} />;
}
