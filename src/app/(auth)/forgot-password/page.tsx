import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotForm } from "@/components/auth/AuthForms";

export const metadata = { title: "Reset Password | BetVexa" };

export default function ForgotPage() {
  return (
    <AuthShell title="Reset Your Password">
      <ForgotForm />
    </AuthShell>
  );
}
