import Link from "next/link";
import {
  ChevronRight,
  Eye,
  Gift,
  Headset,
  Heart,
  History,
  LogOut,
  RefreshCw,
  Settings,
  Ticket,
  Trophy,
  User,
  WalletCards,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { LogoutButton } from "@/components/LogoutButton";
import { requireViewer, money } from "@/server/view";

export const dynamic = "force-dynamic";

export const metadata = { title: "My Account | BetVexa" };

const rows = [
  { icon: Trophy, label: "My Matches", href: "/my-matches" },
  { icon: WalletCards, label: "My Wallet", href: "/wallet" },
  { icon: User, label: "My Account", href: "/profile", hint: "Country & email" },
  { icon: Headset, label: "Customer Service", href: "/support" },
  { icon: Heart, label: "Promotions", href: "/promotions" },
  { icon: History, label: "Transaction History", href: "/transactions" },
];

export default async function AccountPage() {
  const { user, wallet, headerUser } = await requireViewer();
  return (
    <>
      <Header user={headerUser} />
      <main className="page">
        <section className="acc-top">
          <div className="inner" style={{ padding: "0 14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/avatar.webp"
                alt=""
                width={50}
                height={50}
                style={{ width: 50, height: 50, borderRadius: "50%", objectFit: "cover", border: "2px solid rgba(255,255,255,.25)", background: "#111", flex: "none" }}
              />
              <Link href="/profile" style={{ flex: 1 }}>
                <h1 style={{ fontSize: 17, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                  {user.name} <ChevronRight size={16} />
                </h1>
                <p style={{ fontSize: 11, color: "#aab" }}>Account · {user.country === "NG" ? "Nigeria" : "Ghana"}</p>
              </Link>
              <Link href="/profile" aria-label="Account settings">
                <Settings size={20} strokeWidth={1.8} />
              </Link>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16, fontSize: 12.25 }}>
              <span>
                Total Balance
              </span>
              <span style={{ fontSize: 21, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
                {money(wallet.balance, wallet.currency)} <Eye size={16} strokeWidth={1.8} />
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
              <Link href="/deposit" className="btn btn-green">
                <WalletCards size={17} strokeWidth={1.8} />
                Deposit
              </Link>
              <Link href="/withdraw" className="btn btn-outline-green">
                <WalletCards size={17} strokeWidth={1.8} />
                Withdraw
              </Link>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3,1fr)",
                background: "var(--ink-2)",
                borderRadius: 5,
                marginTop: 12,
                padding: "12px 0",
                fontSize: 10.5,
                fontWeight: 600,
                textAlign: "center",
              }}
            >
              {[
                { i: Ticket, t: "Sports Bet History", h: "/my-bets" },
                { i: RefreshCw, t: "Transaction Records", h: "/transactions" },
                { i: Gift, t: "Gifts & Rewards", h: "/promotions" },
              ].map(({ i: I, t, h }, idx) => (
                <Link key={t} href={h} style={{ borderLeft: idx ? "1px solid rgba(255,255,255,.12)" : "none" }}>
                  <I size={20} strokeWidth={1.6} style={{ margin: "0 auto 6px" }} />
                  {t}
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="acc-list">
          <div className="inner">
            {rows.map(({ icon: I, label, href, hint }) => (
              <Link key={label} href={href} className="acc-row">
                <I size={22} strokeWidth={1.6} />
                <span>{label}</span>
                {hint && <span className="hint">{hint}</span>}
                <ChevronRight size={18} className="chev" style={{ marginLeft: hint ? 0 : "auto" }} />
              </Link>
            ))}
            <LogoutButton label="Log Out" className="acc-row" style={{ width: "100%", background: "none", border: 0, height: 44, fontSize: 14, fontWeight: 500 }}>
              <LogOut size={18} strokeWidth={1.6} />
              <span>Log Out</span>
              <ChevronRight size={18} className="chev" style={{ marginLeft: "auto" }} />
            </LogoutButton>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0 12px", fontSize: 11.5, color: "#666" }}>
              <b>18+</b>
              <span>© 2026 BetVexa. All rights reserved.</span>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
