import Link from "next/link";

/**
 * Wordmark in bold italic Montserrat, in two tones: "Bet" in the base colour and "Vexa" in a gold gradient
 * (on red) or a deep-green gradient (on light backgrounds), with a speed slash before the V, a swoosh underline
 * and a slow shine. The lightning mark is only the favicon / app icon.
 */
export function Logo({ size = 24.5, color = "#fff", tone }: { size?: number; color?: string; tone?: "red" | "dark" | "light" }) {
  const t = tone ?? (color === "#fff" ? "red" : "light");
  const onRed = t !== "light"; // red and dark backgrounds both get the gold "Vexa"
  return (
    <Link href="/" aria-label="BetVexa home" className={`logo ${onRed ? "on-red" : "on-light"}`} style={{ fontSize: size, color }}>
      <span className="lg-bet">Bet</span>
      <span className="lg-vexa">Vexa</span>
    </Link>
  );
}
