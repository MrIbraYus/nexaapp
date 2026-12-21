import { BottomNav } from "@/components/BottomNav";
import { FloatingButtons } from "@/components/FloatingButtons";
import { BetSlip } from "@/components/slip/BetSlip";
import { WelcomeToast } from "@/components/WelcomeToast";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      {children}
      <FloatingButtons />
      <BetSlip />
      <BottomNav />
      <WelcomeToast />
    </div>
  );
}
