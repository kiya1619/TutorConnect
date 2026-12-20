import assert from "node:assert/strict";
import { Prisma } from "@prisma/client";

import {
  calculateSessionMoney,
} from "../src/lib/session-money";

const decimal = (value: string) =>
  new Prisma.Decimal(value);

const cases = [
  {
    hours: "2",
    rate: "500",
    commission: "30",
    billed: "1000.00",
    admin: "300.00",
    tutor: "700.00",
  },

  {
    hours: "1.5",
    rate: "500",
    commission: "30",
    billed: "750.00",
    admin: "225.00",
    tutor: "525.00",
  },

  {
    hours: "2.25",
    rate: "300",
    commission: "25",
    billed: "675.00",
    admin: "168.75",
    tutor: "506.25",
  },

  {
    hours: "1",
    rate: "100",
    commission: "0",
    billed: "100.00",
    admin: "0.00",
    tutor: "100.00",
  },

  {
    hours: "1",
    rate: "100",
    commission: "100",
    billed: "100.00",
    admin: "100.00",
    tutor: "0.00",
  },

  {
    hours: "1",
    rate: "10.05",
    commission: "30",
    billed: "10.05",
    admin: "3.02",
    tutor: "7.03",
  },
];

for (const item of cases) {
  const result = calculateSessionMoney(
    decimal(item.hours),
    decimal(item.rate),
    decimal(item.commission)
  );

  assert.equal(
    result.billedAmount.toFixed(2),
    item.billed
  );

  assert.equal(
    result.adminAmount.toFixed(2),
    item.admin
  );

  assert.equal(
    result.tutorAmount.toFixed(2),
    item.tutor
  );

  assert.ok(
    result.adminAmount
      .plus(result.tutorAmount)
      .equals(result.billedAmount)
  );

  console.log(
    "PASS:",
    item.hours,
    "hours at",
    item.rate,
    "commission",
    item.commission + "%"
  );
}

assert.throws(() => {
  calculateSessionMoney(
    decimal("-1"),
    decimal("500"),
    decimal("30")
  );
});

assert.throws(() => {
  calculateSessionMoney(
    decimal("1"),
    decimal("500"),
    decimal("101")
  );
});

assert.throws(() => {
  calculateSessionMoney(
    decimal("25"),
    decimal("500"),
    decimal("30")
  );
});

console.log("All session financial tests passed.");
