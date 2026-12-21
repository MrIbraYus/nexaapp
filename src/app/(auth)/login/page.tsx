import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthForms";
import { getCurrentUser } from "@/server/auth";

export const metadata = { title: "Login | BetVexa" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const registered = (await searchParams).registered === "1";
  if (await getCurrentUser()) redirect("/");
  return (
    <AuthShell title="Log In to BetVexa">
      <LoginForm registered={registered} />
    </AuthShell>
  );
}
