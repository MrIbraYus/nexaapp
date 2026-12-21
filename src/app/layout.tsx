import type { Metadata, Viewport } from "next";
import { Montserrat, Roboto } from "next/font/google";
import "./globals.css";

// Same web font BetNexa ships, so weights and text widths match on every device (Windows/Android would otherwise fall back to Arial).
const bodyFont = Roboto({ subsets: ["latin"], weight: ["300", "400", "500", "700", "900"], style: ["normal", "italic"], variable: "--font-roboto", display: "swap" });
const logoFont = Montserrat({ subsets: ["latin"], weight: ["700"], style: ["italic"], variable: "--font-logo" });

export const metadata: Metadata = {
  title: "BetVexa — Sports Betting, Live Odds & Games",
  description: "BetVexa: football betting, live odds and games for Ghana and Nigeria.",
  openGraph: { title: "BetVexa", description: "Sports betting, live odds & games." },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#e7192d",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${logoFont.variable} ${bodyFont.variable}`}>
      <body>
        {children}
      </body>
    </html>
  );
}
