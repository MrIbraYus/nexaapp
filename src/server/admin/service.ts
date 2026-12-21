import { hashPassword } from "../auth";
import { getStore } from "../store";
import { PaymentError } from "../payments/types";
import { balanceOf } from "../ledger/ledger";

const DAY = 86_400_000;

export async function adminOverview() {
  return getStore().read((db) => {
    const now = Date.now();
    const users = Object.values(db.users);
    const bets = Object.values(db.bets);
    const pays = Object.values(db.payments);
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
    const byCur = (cur: "GHS" | "NGN") => {
      const dep = pays.filter((p) => p.direction === "deposit" && p.status === "succeeded" && p.currency === cur);
      const wd = pays.filter((p) => p.direction === "withdrawal" && p.status === "succeeded" && p.currency === cur);
      const b = bets.filter((x) => x.currency === cur);
      return {
        deposits: sum(dep.map((p) => p.amount)),
        withdrawals: sum(wd.map((p) => p.amount)),
        staked: sum(b.map((x) => x.stake)),
        paidOut: sum(b.map((x) => x.payout ?? 0)),
        openExposure: sum(b.filter((x) => x.status === "open").map((x) => x.potentialWin)),
        walletLiability: sum(users.filter((u) => u.currency === cur).map((u) => Math.max(0, balanceOf(db, u.id, cur)))),
      };
    };
    // A session is "active" while its cookie has not expired; the app does not track last-seen per request.
    const activeUsers = new Set(Object.values(db.sessions).filter((s) => new Date(s.expires).getTime() > now).map((s) => s.userId));
    return {
      users: users.length,
      newUsers24h: users.filter((u) => now - new Date(u.createdAt).getTime() < DAY).length,
      activeSessions: activeUsers.size,
      betsTotal: bets.length,
      betsOpen: bets.filter((b) => b.status === "open").length,
      bets24h: bets.filter((b) => now - new Date(b.createdAt).getTime() < DAY).length,
      pendingPayments: pays.filter((p) => p.status === "pending" || p.status === "processing").length,
      GHS: byCur("GHS"),
      NGN: byCur("NGN"),
    };
  });
}

export async function adminUsers() {
  return getStore().read((db) => {
    const live = new Set(Object.values(db.sessions).filter((s) => new Date(s.expires).getTime() > Date.now()).map((s) => s.userId));
    return Object.values(db.users)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .map((u) => ({
        id: u.id, name: u.name, email: u.email, phone: u.phone ?? "", country: u.country, currency: u.currency, role: u.role,
        disabled: !!u.disabled, signedIn: live.has(u.id), createdAt: u.createdAt,
        balance: balanceOf(db, u.id, u.currency),
        bets: Object.values(db.bets).filter((b) => b.userId === u.id).length,
      }));
  });
}

export async function adminBets(limit = 100) {
  return getStore().read((db) =>
    Object.values(db.bets).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, limit)
      .map((b) => ({ ...b, user: db.users[b.userId]?.email ?? b.userId })),
  );
}

export async function adminPayments(limit = 100) {
  return getStore().read((db) =>
    Object.values(db.payments).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, limit)
      .map((p) => ({ ...p, user: db.users[p.userId]?.email ?? p.userId })),
  );
}

export async function adminSetPassword(userId: string, password: string) {
  if (password.length < 8) throw new PaymentError("INVALID_INPUT", "Password must be at least 8 characters.");
  const hash = await hashPassword(password);
  await getStore().update((db) => {
    const u = db.users[userId];
    if (!u) throw new PaymentError("NOT_FOUND", "User not found.", 404);
    u.passwordHash = hash;
    // sign the user out everywhere
    for (const [k, s] of Object.entries(db.sessions)) if (s.userId === userId) delete db.sessions[k];
  });
}

export async function adminSetDisabled(userId: string, disabled: boolean, actorId: string) {
  if (userId === actorId) throw new PaymentError("INVALID_INPUT", "You cannot disable your own account.");
  await getStore().update((db) => {
    const u = db.users[userId];
    if (!u) throw new PaymentError("NOT_FOUND", "User not found.", 404);
    u.disabled = disabled;
    if (disabled) for (const [k, s] of Object.entries(db.sessions)) if (s.userId === userId) delete db.sessions[k];
  });
}
