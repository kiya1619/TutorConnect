import { currentUser } from "@/lib/access";
import { db } from "@/lib/db";
import { storage } from "@/lib/storage";
import { z } from "zod";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  const user = await currentUser();

  if (!user) {
    return new Response("Unauthorized", {
      status: 401,
    });
  }

  if (user.role !== "ADMIN") {
    return new Response("Forbidden", {
      status: 403,
    });
  }

  const { id } = await context.params;

  if (!z.string().cuid().safeParse(id).success) {
    return new Response("Not found", {
      status: 404,
    });
  }

  const document = await db.tutorDocument.findUnique({
    where: { id },
  });

  if (!document) {
    return new Response("Not found", {
      status: 404,
    });
  }

  try {
    const bytes = await storage.read(
      document.filePath
    );

    const extension =
      document.mimeType === "application/pdf"
        ? "pdf"
        : document.mimeType === "image/png"
          ? "png"
          : "jpg";

    const filename =
      `${document.type.toLowerCase()}-${document.id}.${extension}`;

    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": document.mimeType,

        "Content-Disposition":
          `attachment; filename="${filename}"`,

        "X-Content-Type-Options": "nosniff",

        "Cache-Control": "private, no-store",

        "Content-Security-Policy": "sandbox",
      },
    });

  } catch {
    return new Response("File unavailable", {
      status: 404,
    });
  }
}
