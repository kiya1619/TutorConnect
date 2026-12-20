import { Prisma } from "@prisma/client";

// All money is calculated with decimal arithmetic.
// Never use JavaScript floating-point numbers for money.

type Decimal = Prisma.Decimal;

export function calculateSessionMoney(
  hours: Decimal,
  hourlyRate: Decimal,
  commissionPercent: Decimal
) {
  if (
    !hours.isFinite() ||
    !hourlyRate.isFinite() ||
    !commissionPercent.isFinite() ||
    hours.lte(0) ||
    hours.gt(24) ||
    hourlyRate.lte(0) ||
    commissionPercent.lt(0) ||
    commissionPercent.gt(100)
  ) {
    throw new Error("Invalid financial values.");
  }

  const billedAmount = hours
    .mul(hourlyRate)
    .toDecimalPlaces(
      2,
      Prisma.Decimal.ROUND_HALF_UP
    );

  const adminAmount = billedAmount
    .mul(commissionPercent)
    .div(100)
    .toDecimalPlaces(
      2,
      Prisma.Decimal.ROUND_HALF_UP
    );

  // Subtraction ensures the two shares always add
  // up to exactly the billed amount.
  const tutorAmount = billedAmount.minus(adminAmount);

  return {
    billedAmount,
    adminAmount,
    tutorAmount,
    rateSnapshot: hourlyRate,
    commissionSnapshot: commissionPercent,
  };
}
