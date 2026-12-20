import { NextRequest, NextResponse } from "next/server";
import { dispatchTelegramReports } from "@/actions/reports";

export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sent = await dispatchTelegramReports();
  return NextResponse.json({ sent });
}
