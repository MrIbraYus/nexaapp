import Link from "next/link";
import { ListOrdered, LogOut, Search } from "lucide-react";
import { Logo } from "./Logo";
import { LogoutButton } from "./LogoutButton";

type Props = {
  user?: { balance: string; currency: string } | null;
};

export function Header({ user }: Props) {
  return (
    <header className="header">
      <Logo />
      <nav className="hnav" aria-label="Main">
        {[["Home", "/"], ["Live", "/live"], ["Sports", "/sports"], ["Teams", "/teams"], ["Standings", "/standings"], ["Games", "/games"], ["Virtual", "/virtual"], ["My Matches", "/my-matches"]].map(([t, h]) => (
          <Link key={h} href={h}>{t}</Link>
        ))}
      </nav>
      <span style={{ flex: 1 }} />
      <button aria-label="Search games" style={{ background: "none", border: 0, color: "#fff", display: "grid" }}>
        <Search size={22} strokeWidth={1.8} />
      </button>
      {user ? (
        <>
          <Link
            href="/my-matches"
            style={{
              border: "1px solid #fff",
              borderRadius: 4,
              padding: "2px 6px",
              fontSize: 8.5,
              fontWeight: 800,
              lineHeight: 1.1,
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <span>
              MY
              <br />
              BETS
            </span>
            <ListOrdered size={16} strokeWidth={1.8} />
          </Link>
          <Link
            href="/wallet"
            aria-label="Wallet and transactions"
            style={{
              border: "1px solid #fff",
              borderRadius: 6,
              padding: "3px 8px 3px 4px",
              fontSize: 12.5,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/avatar.webp"
              alt=""
              width={24}
              height={24}
              style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover", background: "#111", flex: "none" }}
            />
            {user.currency}
            {user.balance}
          </Link>
          <LogoutButton style={{ background: "none", border: 0, color: "#fff", display: "grid" }}>
            <LogOut size={20} strokeWidth={1.8} />
          </LogoutButton>
        </>
      ) : (
        <>
          <Link href="/register" className="btn-white-sm">
            Join Now
          </Link>
          <Link href="/login" className="btn-line-sm">
            Log in
          </Link>
        </>
      )}
    </header>
  );
}
