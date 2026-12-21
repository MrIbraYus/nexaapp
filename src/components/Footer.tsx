import Link from "next/link";
import { Headset, Mail, MapPin, MessageCircle, Send } from "lucide-react";
import { Logo } from "./Logo";

const pay = [
  { n: "AT", f: "at" },
  { n: "MTN", f: "mtn" },
  { n: "Telecel", f: "telecel" },
  { n: "VISA", f: "visa" },
  { n: "Mastercard", f: "mastercard" },
  { n: "GTBank", f: "gtbank" },
];

const support = process.env.SUPPORT_EMAIL ?? "support@betvexa.example";

export function Footer({ country = "Ghana" }: { country?: string }) {
  return (
    <footer className="footer">
      <div className="footer-in footer-grid">
        <div className="footer-brand">
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Logo size={28} color="var(--green)" tone="dark" />
          <p style={{ borderLeft: "1px solid rgba(255,255,255,.25)", paddingLeft: 14, fontSize: 14, fontWeight: 600, lineHeight: "21px", width: 128 }}>
            Official Sports Betting Partner
          </p>
        </div>
        <p style={{ fontSize: 12.25, color: "rgba(255,255,255,.6)", marginTop: 17.5 }}>Payment methods</p>
        <div className="pay-grid" role="list" aria-label="Payment methods">
          {pay.map((p) => (
            <div key={p.n} role="listitem">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/images/pay/${p.f}.png`} alt={p.n} width={28} height={28} loading="lazy" />
            </div>
          ))}
        </div>
        </div>

        <div className="footer-cols">
          <nav aria-label="Footer navigation">
            <h2>General</h2>
            <Link className="flink" href="/sports?tab=all">Sports</Link>
            <Link className="flink" href="/live">Live Betting</Link>
            <Link className="flink" href="/promotions">Promotions</Link>
            <Link className="flink" href="/account">My Account</Link>
          </nav>
          <div>
            <h2>Customer Service</h2>
            <Link href="/support" className="btn btn-red" style={{ marginTop: 10.5 }}>
              <Send size={18} strokeWidth={1.8} />
              Contact Customer Service
            </Link>
            <div style={{ marginTop: 10.5 }}>
              <Link href="/help" className="slink"><MessageCircle size={18} /> Help Centre</Link>
              <Link href="/responsible-gaming" className="slink"><Headset size={18} /> Responsible Gaming</Link>
              <a href={`mailto:${support}`} className="slink"><Mail size={18} /> {support}</a>
            </div>
          </div>
        </div>
      </div>
      <div className="legal">
        <p>Age 18 and above only. Play Responsibly. Betting is addictive and can be psychologically harmful.</p>
        <div className="copy">
          <span>© 2026 BetVexa. All rights reserved.{process.env.GAMING_LICENCE_NO ? ` Licence No. ${process.env.GAMING_LICENCE_NO}` : ""}</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <MapPin size={13} color="#e7192d" /> {country}
          </span>
        </div>
      </div>
    </footer>
  );
}
