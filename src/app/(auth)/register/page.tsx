import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/AuthForms";
import { getCurrentUser } from "@/server/auth";

export const metadata = { title: "Join Free | BetVexa" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <AuthShell title="Create Your BetVexa Account">
      <RegisterForm />
    </AuthShell>
  );
}
