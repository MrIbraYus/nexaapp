import type { Currency } from "../payments/types";

/** Bet rules (minor units). Change here only. */
export const stakeLimits: Record<Currency, { min: number; max: number }> = {
  GHS: { min: 100, max: 1_000_000 },
  NGN: { min: 10_000, max: 100_000_000 },
};
/** A single bet can never pay more than this. */
export const maxPayout: Record<Currency, number> = { GHS: 50_000_000, NGN: 5_000_000_000 };
export const MAX_SELECTIONS = 20;
export const BOOKING_DAYS = 30;
