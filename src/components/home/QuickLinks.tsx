import Link from "next/link";
import { Search, Send, Share2, Trophy, Tv } from "lucide-react";

const items = [
  { href: "/sports?tab=all", label: "All Sports", icon: <Trophy size={21} strokeWidth={1.6} /> },
  { href: "/live", label: "Live", icon: <Tv size={21} strokeWidth={1.6} /> },
  { href: "/sports?tab=booking", label: "Load Code", icon: <Share2 size={21} strokeWidth={1.6} /> },
  { href: "/games", label: "Games", icon: <Send size={21} strokeWidth={1.6} /> },
  { href: "/virtual", label: "Virtuals", icon: <span className="vmark">V</span> },
  { href: "/verify-bet", label: "Verify Bet", icon: <Search size={21} strokeWidth={1.6} /> },
];

export function QuickLinks() {
  return (
    <nav className="quick" aria-label="Quick links">
      {items.map((it) => (
        <Link key={it.label} href={it.href}>
          {it.icon}
          <span>{it.label}</span>
        </Link>
      ))}
    </nav>
  );
}
