"use client";
import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, Lock, Mail, Phone, User } from "lucide-react";

function Field({ label, icon, children, extra }: { label: string; icon: React.ReactNode; children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <fieldset className="af">
      <legend>{label}</legend>
      {icon}
      {children}
      {extra}
    </fieldset>
  );
}

function PasswordInput({ value, onChange, placeholder, autoComplete }: { value: string; onChange: (v: string) => void; placeholder: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <input type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} required />
      <button type="button" className="af-eye" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </>
  );
}

async function post(url: string, body: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return (await r.json()) as { ok: boolean; data?: { name?: string }; error?: { message: string } };
}

export function LoginForm({ registered = false }: { registered?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const j = await post("/api/auth/login", { email, password }).catch(() => null);
    if (j?.ok) {
      // shown once on the next page as the "Signed in / Welcome back" notice
      try { sessionStorage.setItem("vx-welcome", String(j.data?.name ?? "")); } catch { /* private mode: no notice */ }
      window.location.href = "/";
    }
    else {
      setError(j?.error?.message ?? "Network problem. Please try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} method="post" className="af-form">
        {registered && <p className="af-ok" role="status">Account created. Log in with your email and password.</p>}
        <Field label="Email Address" icon={<Mail size={16} className="af-ic" />}>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" autoComplete="email" required />
        </Field>
        <Field label="Password" icon={<Lock size={16} className="af-ic" />}>
          <PasswordInput value={password} onChange={setPassword} placeholder="Enter your password" autoComplete="current-password" />
        </Field>
        {error && <p className="af-err" role="alert">{error}</p>}
        <button className="af-submit" disabled={busy}>{busy ? "Please wait…" : "Login"}</button>
      </form>
      <p className="af-links"><Link href="/forgot-password">Forgot Password?</Link></p>
      <p className="af-foot">New to BetVexa? <Link href="/register">Sign up</Link></p>
    </>
  );
}

const score = (p: string) =>
  [p.length >= 8, /[a-z]/.test(p) && /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p) || p.length >= 12].filter(Boolean).length;

export function RegisterForm() {
  const [f, setF] = useState({ name: "", email: "", country: "GH" as "GH" | "NG", phone: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));
  const gh = f.country === "GH";
  const s = score(f.password);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (f.password !== f.confirm) return setError("Passwords do not match.");
    setBusy(true);
    setError("");
    const j = await post("/api/auth/register", f).catch(() => null);
    if (j?.ok) window.location.href = "/login?registered=1"; // sign in with the new details
    else {
      setError(j?.error?.message ?? "Network problem. Please try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} method="post" className="af-form">
        <Field label="Full Name" icon={<User size={16} className="af-ic" />}>
          <input value={f.name} onChange={(e) => set("name")(e.target.value)} placeholder="Your full name" autoComplete="name" required />
        </Field>
        <Field label="Email Address" icon={<Mail size={16} className="af-ic" />}>
          <input type="email" value={f.email} onChange={(e) => set("email")(e.target.value)} placeholder="your@email.com" autoComplete="email" required />
        </Field>
        <div>
          <p className="af-sub">Country</p>
          <div className="af-country">
            <button type="button" className={gh ? "on" : ""} onClick={() => set("country")("GH")}><i>GH</i><b>Ghana</b><span>GH₵</span></button>
            <button type="button" className={!gh ? "on" : ""} onClick={() => set("country")("NG")}><i>NG</i><b>Nigeria</b><span>₦</span></button>
          </div>
          <p className="af-hint">Your wallet, deposits, withdrawals and stakes will all be in {gh ? "GHS (GH₵)" : "NGN (₦)"}.</p>
        </div>
        <div>
          <p className="af-sub">Phone Number</p>
          <div className="af-phone">
            <Phone size={16} className="af-ic" />
            <b>{gh ? "+233" : "+234"}</b>
            <input inputMode="tel" value={f.phone} onChange={(e) => set("phone")(e.target.value)} placeholder={gh ? "24 000 0000" : "803 000 0000"} autoComplete="tel-national" required />
          </div>
        </div>
        <Field label="Password" icon={<Lock size={16} className="af-ic" />}>
          <PasswordInput value={f.password} onChange={set("password")} placeholder="Create a password" autoComplete="new-password" />
        </Field>
        <div className="af-meter" aria-hidden>
          {[0, 1, 2, 3].map((i) => <span key={i} className={i < s ? `s${s}` : ""} />)}
        </div>
        <p className="af-hint" style={{ marginTop: -6 }}>Password strength</p>
        <Field label="Confirm Password" icon={<Lock size={16} className="af-ic" />}>
          <PasswordInput value={f.confirm} onChange={set("confirm")} placeholder="Repeat your password" autoComplete="new-password" />
        </Field>
        {error && <p className="af-err" role="alert">{error}</p>}
        <button className="af-submit" disabled={busy}>{busy ? "Please wait…" : "Create Account"}</button>
      </form>
      <p className="af-foot">Already have an account? <Link href="/login">Log in</Link></p>
    </>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <>
      <p className="af-lead">Enter your email address and we’ll send you a password reset link.</p>
      <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="af-form">
        <Field label="Email Address" icon={<Mail size={16} className="af-ic" />}>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" required />
        </Field>
        {sent && <p className="af-err" role="status">Reset emails are not set up yet. Please contact customer service to reset your password.</p>}
        <button className="af-submit">Send Reset Link</button>
      </form>
      <p className="af-foot">Remembered your password? <Link href="/login">Log in</Link></p>
    </>
  );
}
