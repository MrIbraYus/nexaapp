"use client";
import type { ReactNode } from "react";

export function LogoutButton({ children, className, style, label = "Log out" }: { children: ReactNode; className?: string; style?: React.CSSProperties; label?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={className}
      style={style}
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.href = "/";
      }}
    >
      {children}
    </button>
  );
}
