import { redirect } from "next/navigation";
import { getCurrentUser } from "./auth";
import { currencySymbol } from "./payments/config";
import { getWallet } from "./payments/service";
import { getStore } from "./store";
import { hasDue, settleDueFor } from "./virtuals/service";
import type { Currency } from "./payments/types";

export const money = (minor: number, c: Currency) =>
  `${currencySymbol[c]} ${(minor / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmt = (minor: number) => (minor / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Signed-in user, wallet and header chip, or null when logged out. */
export async function getViewer() {
  const user = await getCurrentUser();
  if (!user) return null;
  // pay out any virtual round that has finished since the last visit
  if (await getStore().read((db) => hasDue(db, user.id))) await settleDueFor(user.id);
  const wallet = await getWallet(user.id);
  return { user, wallet, headerUser: { currency: `${currencySymbol[wallet.currency]} `, balance: fmt(wallet.balance) } };
}

/** Pages that need an account send visitors to the login page. */
export async function requireViewer() {
  const v = await getViewer();
  if (!v) redirect("/login");
  return v;
}
