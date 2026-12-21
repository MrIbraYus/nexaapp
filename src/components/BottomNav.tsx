"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Solid icons, drawn to match BetNexa's bottom bar. They take their colour from the link (currentColor). */
const S = { width: 24, height: 24, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true } as const;

const HomeIcon = () => (
  <svg {...S}><path d="M12 2.6 1.8 11.4a1 1 0 0 0 .65 1.76H4.6V20a1.4 1.4 0 0 0 1.4 1.4h3.6v-6.2h4.8v6.2H18a1.4 1.4 0 0 0 1.4-1.4v-6.84h2.15a1 1 0 0 0 .65-1.76L12 2.6Z" /></svg>
);
const MenuIcon = () => (
  <svg {...S}><rect x="2.5" y="4.2" width="19" height="3.4" rx="1.1" /><rect x="2.5" y="10.3" width="19" height="3.4" rx="1.1" /><rect x="2.5" y="16.4" width="19" height="3.4" rx="1.1" /></svg>
);
const GamesIcon = () => (
  <svg viewBox="0 0 36 28" width="36" height="28" aria-hidden className="gamepad">
    <path d="M10 3h16c6 0 8 6 8 12 0 7-4 11-8 8l-5-4h-6l-5 4c-4 3-8-1-8-8C2 9 4 3 10 3Z" fill="oklch(56% .12 290)" stroke="oklch(98% 0 0)" strokeWidth="2" />
    <path d="M8 12h7m-3.5-3.5v7" stroke="oklch(98% 0 0)" strokeWidth="3" strokeLinecap="round" fill="none" />
    <g fill="oklch(98% 0 0)"><circle cx="26" cy="9" r="1.5" /><circle cx="23" cy="12" r="1.5" /><circle cx="29" cy="12" r="1.5" /><circle cx="26" cy="15" r="1.5" /></g>
  </svg>
);
const OpenBetsIcon = () => (
  <svg {...S}>
    <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M4.3 9.6A8.2 8.2 0 0 1 18.6 6.4" />
      <path d="M19.7 14.4A8.2 8.2 0 0 1 5.4 17.6" />
    </g>
    <path d="M21.4 4.2v5.6h-5.6l5.6-5.6Z" />
    <path d="M2.6 19.8v-5.6h5.6l-5.6 5.6Z" />
    <path d="M12.6 6.4v1.3c1.9.25 3 1.3 3 2.8h-1.7c0-.7-.6-1.25-1.5-1.25h-.4c-.95 0-1.55.45-1.55 1.1 0 .6.5.9 1.6 1.2l.9.25c2 .55 2.8 1.45 2.8 2.9 0 1.55-1.2 2.6-3.1 2.85v1.3h-1.4v-1.3c-2-.25-3.2-1.45-3.2-3.15h1.75c0 .9.7 1.5 1.75 1.5h.4c1.05 0 1.7-.5 1.7-1.2 0-.65-.5-.95-1.6-1.25l-.85-.25c-1.9-.5-2.85-1.4-2.85-2.85 0-1.45 1.1-2.5 2.9-2.75V6.4h1.4Z" />
  </svg>
);
const MeIcon = () => (
  <svg {...S}><circle cx="12" cy="7.6" r="4.4" /><path d="M3.4 20.4c0-4.1 3.7-6.6 8.6-6.6s8.6 2.5 8.6 6.6a1 1 0 0 1-1 1H4.4a1 1 0 0 1-1-1Z" /></svg>
);

const items = [
  { href: "/", label: "Home", icon: <HomeIcon />, match: (p: string) => p === "/" },
  { href: "/sports", label: "AZ Menu", icon: <MenuIcon />, match: (p: string) => p.startsWith("/sports") || p.startsWith("/match") },
  { href: "/games", label: "Games", icon: <GamesIcon />, cls: "games", match: (p: string) => p.startsWith("/games") },
  { href: "/open-bets", label: "Open Bets", icon: <OpenBetsIcon />, match: (p: string) => p.startsWith("/open-bets") },
  { href: "/account", label: "Me", icon: <MeIcon />, match: (p: string) => ["/account", "/wallet", "/deposit", "/withdraw", "/profile", "/transactions", "/my-bets"].some((x) => p.startsWith(x)) },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="bottom-nav" aria-label="Bottom navigation">
      <ul>
        {items.map((it) => (
          <li key={it.href}>
            <Link href={it.href} className={it.cls} aria-current={it.match(path) ? "page" : undefined}>
              {it.icon}
              <span>{it.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
