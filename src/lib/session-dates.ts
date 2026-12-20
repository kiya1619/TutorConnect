import { z } from "zod";

export function platformToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIMEZONE || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find((item) => item.type === type)?.value;

  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function formatSessionDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function sessionDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

export const sessionDateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = sessionDate(value);

    return (
      !Number.isNaN(date.getTime()) &&
      formatSessionDate(date) === value &&
      value >= "1900-01-01" &&
      value <= platformToday()
    );
  });
