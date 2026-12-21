import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CountryPicker } from "@/components/pages/Forms";
import { requireViewer } from "@/server/view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile Settings | BetVexa" };

export default async function ProfilePage() {
  const { user, headerUser } = await requireViewer();
  return (
    <>
      <Header user={headerUser} />
      <main className="page">
        <div className="pr-wrap">
          <h1><Link href="/account" aria-label="Back"><ChevronLeft size={16} /></Link> MY ACCOUNT</h1>
          <section className="pr-card">
            <h2>Country</h2>
            <p>Sets your wallet currency, deposit and withdrawal options and phone format.</p>
            <CountryPicker country={user.country} />
          </section>
          <section className="pr-card">
            <h2>Email address</h2>
            <p>Changing your email needs a confirmation link, and email sending is not set up yet.</p>
            <label className="pr-lab">Email<input value={user.email} readOnly /></label>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
