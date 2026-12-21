import { NextResponse } from "next/server";
import { storage } from "@/lib/storage";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const { key } = await params;

  if (!/^[a-f0-9-]{36}\.(jpg|png)$/.test(key)) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const image = await storage.read(key);

    return new NextResponse(new Uint8Array(image), {
      headers: {
        "Cache-Control": "public, max-age=86400",
        "Content-Type": key.endsWith(".png")
          ? "image/png"
          : "image/jpeg",
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return new NextResponse("Not found", { status: 404 });
    }

    throw error;
  }
}
