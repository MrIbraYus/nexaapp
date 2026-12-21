import type { Currency } from "./types";

/** Single place for payment rules. Change limits here, nowhere else. */

type Limits = { min: number; max: number }; // minor units
export const limits: Record<Currency, { deposit: Limits; withdrawal: Limits }> = {
  // Ghana matches BetNexa: deposit 250 - 100,000, withdrawal 1,000 - 500,000. Nigeria is scaled by us.
  GHS: { deposit: { min: 25_000, max: 10_000_000 }, withdrawal: { min: 100_000, max: 50_000_000 } },
  NGN: { deposit: { min: 250_000, max: 100_000_000 }, withdrawal: { min: 1_000_000, max: 500_000_000 } },
};

/** Fee per direction in basis points of the amount. */
export const feeBps = { deposit: 0, withdrawal: 0 };

export const currencySymbol: Record<Currency, string> = { GHS: "GH₵", NGN: "₦" };
