import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { UserActions } from "@/components/admin/UserActions";
import { SettleForm } from "@/components/admin/SettleForm";
import { adminBets, adminOverview, adminPayments, adminUsers } from "@/server/admin/service";
import { getViewer, money } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin | BetVexa", robots: { index: false, follow: false } };

const TABS = ["overview", "users", "bets", "payments", "settle"] as const;
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Africa/Accra", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function Admin({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const v = await getViewer();
  if (!v || v.user.role !== "admin") redirect("/");
  const tab = (TABS as readonly string[]).includes((await searchParams).tab ?? "") ? (await searchParams).tab! : "overview";
  return (
    <>
      <Header user={v.headerUser} />
      <main className="page">
        <div className="inner adm">
          <h1 className="pg-title">Admin</h1>
          <nav className="adm-tabs">
            {TABS.map((t) => <Link key={t} href={`/admin?tab=${t}`} className={t === tab ? "on" : ""}>{t[0].toUpperCase() + t.slice(1)}</Link>)}
          </nav>
          {tab === "overview" && <Overview />}
          {tab === "users" && <Users selfId={v.user.id} />}
          {tab === "bets" && <Bets />}
          {tab === "payments" && <Payments />}
          {tab === "settle" && (<><p className="adm-note">Record a final result. Open bets on that match are settled and winners are paid. Finished matches from the feed settle automatically; use this when a result is missing or wrong.</p><SettleForm /></>)}
        </div>
      </main>
      <Footer />
    </>
  );
}

async function Overview() {
  const o = await adminOverview();
  const cards: [string, string | number][] = [
    ["Registered users", o.users], ["New in 24h", o.newUsers24h], ["Users with an active session", o.activeSessions],
    ["Bets placed", o.betsTotal], ["Open bets", o.betsOpen], ["Bets in 24h", o.bets24h], ["Pending payments", o.pendingPayments],
  ];
  return (
    <>
      <div className="adm-cards">{cards.map(([l, n]) => <div key={l}><b>{n}</b><span>{l}</span></div>)}</div>
      {(["GHS", "NGN"] as const).map((c) => {
        const x = o[c];
        const margin = x.staked - x.paidOut;
        return (
          <section key={c}>
            <h2 className="adm-h">{c}</h2>
            <div className="adm-cards">
              <div><b>{money(x.deposits, c)}</b><span>Deposits</span></div>
              <div><b>{money(x.withdrawals, c)}</b><span>Withdrawals</span></div>
              <div><b>{money(x.staked, c)}</b><span>Staked</span></div>
              <div><b>{money(x.paidOut, c)}</b><span>Paid out</span></div>
              <div><b>{money(margin, c)}</b><span>Stakes minus payouts</span></div>
              <div><b>{money(x.openExposure, c)}</b><span>Open bets would pay</span></div>
              <div><b>{money(x.walletLiability, c)}</b><span>Owed to players (wallets)</span></div>
            </div>
          </section>
        );
      })}
      <p className="adm-note">&ldquo;Active session&rdquo; means a signed-in browser whose login has not expired. The app does not track live presence.</p>
    </>
  );
}

async function Users({ selfId }: { selfId: string }) {
  const rows = await adminUsers();
  return (
    <div className="adm-scroll"><table className="adm-t">
      <thead><tr><th>Name</th><th>Email / phone</th><th>Balance</th><th>Bets</th><th>Joined</th><th>Status</th><th /></tr></thead>
      <tbody>{rows.map((u) => (
        <tr key={u.id}>
          <td>{u.name}{u.role === "admin" && <i className="adm-tag">admin</i>}</td>
          <td>{u.email}<br /><small>{u.phone}</small></td>
          <td>{money(u.balance, u.currency)}</td><td>{u.bets}</td><td>{when(u.createdAt)}</td>
          <td>{u.disabled ? <i className="adm-tag bad">disabled</i> : u.signedIn ? <i className="adm-tag good">signed in</i> : "—"}</td>
          <td><UserActions id={u.id} disabled={u.disabled} self={u.id === selfId} /></td>
        </tr>))}
        {!rows.length && <tr><td colSpan={7}>No users yet.</td></tr>}
      </tbody></table></div>
  );
}

async function Bets() {
  const rows = await adminBets();
  return (
    <div className="adm-scroll"><table className="adm-t">
      <thead><tr><th>Ticket</th><th>User</th><th>Type</th><th>Selections</th><th>Stake</th><th>Odds</th><th>Status</th><th>Placed</th></tr></thead>
      <tbody>{rows.map((b) => (
        <tr key={b.id}>
          <td>{b.code}</td><td>{b.user}</td><td>{b.type}</td>
          <td>{b.selections.map((s) => `${s.matchLabel}: ${s.pick}`).join("; ")}</td>
          <td>{money(b.stake, b.currency)}</td><td>{b.totalOdds.toFixed(2)}</td>
          <td><span className={`chip c-${b.status === "won" ? "succeeded" : b.status === "lost" ? "failed" : "pending"}`}>{b.status.toUpperCase()}</span>{b.payout ? <><br /><small>{money(b.payout, b.currency)}</small></> : null}</td>
          <td>{when(b.createdAt)}</td>
        </tr>))}
        {!rows.length && <tr><td colSpan={8}>No bets yet.</td></tr>}
      </tbody></table></div>
  );
}

async function Payments() {
  const rows = await adminPayments();
  return (
    <div className="adm-scroll"><table className="adm-t">
      <thead><tr><th>Reference</th><th>User</th><th>Type</th><th>Amount</th><th>Status</th><th>Created</th><th>Note</th></tr></thead>
      <tbody>{rows.map((p) => (
        <tr key={p.id}>
          <td>{p.reference}</td><td>{p.user}</td><td>{p.direction}</td><td>{money(p.amount, p.currency)}</td>
          <td><span className={`chip c-${p.status}`}>{p.status.toUpperCase()}</span></td><td>{when(p.createdAt)}</td><td>{p.failureReason ?? ""}</td>
        </tr>))}
        {!rows.length && <tr><td colSpan={7}>No payments yet.</td></tr>}
      </tbody></table></div>
  );
}
