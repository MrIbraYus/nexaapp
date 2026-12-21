import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { getViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Customer Service | BetVexa" };

export default async function Page() {
  const v = await getViewer();
  return (
    <>
      <Header user={v?.headerUser ?? null} />
      <main className="page"><div className="inner info" style={{ padding: "16px 14px 28px" }}>
        <h1 className="pg-title">Customer Service</h1>
        <p>Need help with your account, a deposit or a withdrawal? Email <a href={`mailto:${process.env.SUPPORT_EMAIL ?? "support@betvexa.example"}`}>{process.env.SUPPORT_EMAIL ?? "support@betvexa.example"}</a> with your account email and the payment reference (it starts with VX-).</p>
      </div></main>
      <Footer />
    </>
  );
}
