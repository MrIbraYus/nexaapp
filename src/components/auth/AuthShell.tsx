import { Logo } from "../Logo";

/** Login / register card: wordmark badge on the card edge, big wordmark, title. */
export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="auth-main">
      <div className="auth-card">
        <div className="auth-badge">
          <Logo size={24.5} color="var(--green)" />
        </div>
        <div className="auth-logo">
          <Logo size={32} color="var(--green)" />
        </div>
        <h1 className="auth-title">{title}</h1>
        {children}
      </div>
    </main>
  );
}
