import Link from "next/link";

const cats = [
  { label: "TODAY'S FOOTBALL", href: "/sports?tab=upcoming", color: "#e7192d" },
  { label: "FOOTBALL IN NEXT 3 HOURS", href: "/sports?tab=upcoming", color: "#7b3fc4" },
  { label: "PREMIER LEAGUE", href: "/sports?tab=all", color: "#0b7d33" },
  { label: "INT. FRIENDLIES", href: "/sports?tab=all", color: "#1b1d22" },
];

export function CategoryCards() {
  return (
    <nav className="cats" aria-label="Sports categories">
      {cats.map((c) => (
        <Link key={c.label} href={c.href} className="cat" style={{ borderTopColor: c.color }}>
          {c.label}
        </Link>
      ))}
    </nav>
  );
}
