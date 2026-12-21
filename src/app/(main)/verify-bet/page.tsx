import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { VerifyForm } from "@/components/pages/Forms";
import { getViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verify Bet | BetVexa" };

export default async function VerifyBet() {
  const v = await getViewer();
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <main className="page">
        <div className="inner" style={{ padding: "16px 14px 28px" }}>
          <h1 className="pg-title">VERIFY BET</h1>
          <p className="pg-bal">Enter a betslip booking code or a ticket code to see its status and details.</p>
          <VerifyForm />
          <p className="mf-note" style={{ marginTop: 14, fontSize: 11.5, color: "#6b7280" }}>Booking codes are saved from your bet slip and stay valid for 30 days.</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
