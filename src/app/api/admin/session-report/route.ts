import { PDFDocument, StandardFonts, rgb, PageSizes } from "pdf-lib";
import { currentUser } from "@/lib/access";
import { db } from "@/lib/db";
import { calculateSessionMoney } from "@/lib/session-money";
import { Prisma } from "@prisma/client";

export const runtime = "nodejs";

function validDate(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    ? date
    : null;
}

function printable(value: string) {
  return value.normalize("NFKD").replace(/[^\x20-\x7E]/g, "?");
}

function fitText(value: string, width: number, font: Awaited<ReturnType<PDFDocument["embedFont"]>>, size: number) {
  const text = printable(value);
  if (font.widthOfTextAtSize(text, size) <= width) return text;
  let low = 0;
  let high = text.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (font.widthOfTextAtSize(`${text.slice(0, middle)}...`, size) <= width) low = middle;
    else high = middle - 1;
  }
  return `${text.slice(0, low)}...`;
}

function wrapText(value: string, width: number, font: Awaited<ReturnType<PDFDocument["embedFont"]>>, size: number) {
  const words = printable(value).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && font.widthOfTextAtSize(candidate, size) > width) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  if (user.role !== "ADMIN") return Response.json({ error: "Admin access required." }, { status: 403 });

  const params = new URL(request.url).searchParams;
  const fromValue = params.get("fromDate");
  const toValue = params.get("toDate");
  const fromDate = validDate(fromValue);
  const toDate = validDate(toValue);
  const contractId = params.get("contractId") ?? "";
  const status = params.get("status");
  if (!fromDate || !toDate || fromDate > toDate || !/^[a-z0-9]{20,32}$/i.test(contractId) || !["SUBMITTED", "APPROVED"].includes(status ?? "")) {
    return Response.json({ error: "Invalid report request." }, { status: 400 });
  }

  const sessions = await db.sessionLog.findMany({
    where: {
      contractId,
      status: status as "SUBMITTED" | "APPROVED",
      date: { gte: fromDate, lte: toDate },
    },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    include: {
      contract: {
        select: {
          hourlyRate: true,
          commissionPercent: true,
          parent: { select: { user: { select: { name: true } } } },
          tutor: { select: { user: { select: { name: true } } } },
          request: { select: { subject: true, child: { select: { name: true, grade: true } } } },
        },
      },
    },
  });
  if (sessions.length === 0) return new Response("No session logs found for this report.", { status: 404 });

  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const currency = process.env.DEFAULT_CURRENCY || "ETB";
  const family = sessions[0].contract.parent.user.name;
  const learner = sessions[0].contract.request.child;
  const tutor = sessions[0].contract.tutor.user.name;
  const subject = sessions[0].contract.request.subject;
  const isApproved = status === "APPROVED";
  const totals = sessions.reduce((sum, session) => {
    const money = isApproved
      ? {
          billedAmount: session.billedAmount ?? 0,
          tutorAmount: session.tutorAmount ?? 0,
          adminAmount: session.adminAmount ?? 0,
        }
      : calculateSessionMoney(session.hours, session.contract.hourlyRate, session.contract.commissionPercent);
    return {
      hours: sum.hours.add(session.hours),
      billed: sum.billed.add(money.billedAmount),
      tutor: sum.tutor.add(money.tutorAmount),
      admin: sum.admin.add(money.adminAmount),
    };
  }, {
    hours: new Prisma.Decimal(0),
    billed: new Prisma.Decimal(0),
    tutor: new Prisma.Decimal(0),
    admin: new Prisma.Decimal(0),
  });

  let page = pdf.addPage(PageSizes.A4);
  const { width, height } = page.getSize();
  const left = 48;
  let y = height - 48;
  const line = (text: string, size = 10, font = regular, color = rgb(0.12, 0.16, 0.22)) => {
    page.drawText(printable(text), { x: left, y, size, font, color });
    y -= size + 7;
  };

  line("TUTOR SESSION STATEMENT", 17, bold, rgb(0.02, 0.34, 0.32));
  line(isApproved ? "Approved session and earnings report" : "Session review report - pending approval", 11, bold);
  line(`Date range: ${fromValue} to ${toValue}`);
  line(`Family: ${family}    Learner: ${learner.name} (Grade ${learner.grade})`);
  line(`Tutor: ${tutor}    Subject: ${subject}`);
  y -= 8;
  if (!isApproved) {
    line("Amounts below are estimates until an administrator approves the sessions.", 9, regular, rgb(0.48, 0.30, 0.02));
  }

  const columns = [left, 125, 310, 365, 440, 515];
  const header = () => {
    page.drawRectangle({ x: left - 4, y: y - 7, width: width - left * 2 + 8, height: 23, color: rgb(0.93, 0.96, 0.96) });
    const heads = ["Date", "Lesson", "Hours", "Parent charge", "Tutor amount", "Status"];
    heads.forEach((value, index) => page.drawText(value, { x: columns[index], y, size: 8, font: bold, color: rgb(0.22, 0.28, 0.34) }));
    y -= 27;
  };
  header();
  for (const session of sessions) {
    if (y < 72) {
      page = pdf.addPage(PageSizes.A4);
      y = page.getHeight() - 48;
      header();
    }
    const money = isApproved
      ? { billedAmount: session.billedAmount ?? 0, tutorAmount: session.tutorAmount ?? 0 }
      : calculateSessionMoney(session.hours, session.contract.hourlyRate, session.contract.commissionPercent);
    const values = [
      session.date.toISOString().slice(0, 10),
      session.contract.request.subject,
      session.hours.toFixed(2),
      `${currency} ${money.billedAmount.toFixed(2)}`,
      `${currency} ${money.tutorAmount.toFixed(2)}`,
      isApproved ? "Approved" : "Submitted",
    ];
    values.forEach((value, index) => page.drawText(fitText(value, (columns[index + 1] ?? width - left) - columns[index] - 8, regular, 8), { x: columns[index], y, size: 8, font: regular, color: rgb(0.18, 0.22, 0.28) }));
    y -= 22;
    page.drawLine({ start: { x: left, y: y + 12 }, end: { x: width - left, y: y + 12 }, thickness: 0.4, color: rgb(0.86, 0.89, 0.91) });
    const lessonLines = wrapText(session.lessonTaught, width - left * 2 - 12, regular, 8);
    if (y < 48 && lessonLines.length > 0) {
      page = pdf.addPage(PageSizes.A4);
      y = page.getHeight() - 48;
    }
    page.drawText("Lesson taught:", { x: left + 4, y, size: 8, font: bold, color: rgb(0.35, 0.39, 0.44) });
    y -= 13;
    for (const lessonLine of lessonLines) {
      if (y < 48) {
        page = pdf.addPage(PageSizes.A4);
        y = page.getHeight() - 48;
      }
      page.drawText(lessonLine, { x: left + 4, y, size: 8, font: regular, color: rgb(0.35, 0.39, 0.44) });
      y -= 11;
    }
    y -= 5;
  }
  y -= 8;
  line(`Totals: ${totals.hours.toFixed(2)} hours`, 10, bold);
  line(`Parent charge: ${currency} ${totals.billed.toFixed(2)}`, 10, bold);
  line(`Tutor earnings: ${currency} ${totals.tutor.toFixed(2)}`, 10, bold, rgb(0.02, 0.34, 0.32));
  line(`Platform commission: ${currency} ${totals.admin.toFixed(2)}`, 9, regular);
  y -= 8;
  line(isApproved ? "This report reflects session amounts approved by the administrator." : "This report is for family review. Final amounts are set when the administrator approves the logs.", 8, regular, rgb(0.38, 0.42, 0.47));

  const bytes = await pdf.save({ useObjectStreams: false });
  const body = Buffer.from(bytes);
  return new Response(body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(body.byteLength),
      "Content-Disposition": `attachment; filename="session-report-${fromValue}-${toValue}-${status?.toLowerCase()}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
