"use client";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Smartphone, Landmark, XCircle } from "lucide-react";

type Props = {
  direction: "deposit" | "withdraw";
  currency: "GHS" | "NGN";
  symbol: string;
  country: "GH" | "NG";
  min: number;
  max: number;
  balance: number; // major units
  feePct: number;
  defaultPhone: string;
};
type Result = { status: string; reference: string; failureReason?: string; nextAction?: { type: string; message?: string } };

type PaystackPopup = { resumeTransaction: (code: string, cb: { onSuccess?: () => void; onCancel?: () => void; onError?: (e: { message?: string }) => void }) => void };
declare global { interface Window { PaystackPop?: new () => PaystackPopup } }

/** Loads Paystack's checkout popup script once. */
function loadPaystack(): Promise<boolean> {
  if (window.PaystackPop) return Promise.resolve(true);
  return new Promise((res) => {
    const s = document.createElement("script");
    s.src = "https://js.paystack.co/v2/inline.js";
    s.onload = () => res(!!window.PaystackPop);
    s.onerror = () => res(false);
    document.head.appendChild(s);
  });
}

const NETWORKS = ["MTN", "Telecel", "AirtelTigo"];
const fmt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function PaymentForm({ direction, currency, symbol, country, min, max, balance, feePct, defaultPhone }: Props) {
  const router = useRouter();
  const dep = direction === "deposit";
  const [amount, setAmount] = useState("");
  const [network, setNetwork] = useState(dep ? "MTN" : "");
  const [phone, setPhone] = useState(defaultPhone);
  const [method, setMethod] = useState<"mobile_money" | "bank_transfer">("mobile_money");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const key = useRef(crypto.randomUUID());
  const prefix = country === "NG" ? "+234" : "+233";
  const flag = country === "NG" ? "NG" : "GH";
  const country_ = country === "NG" ? "Nigeria (NGN)" : "Ghana (GHS)";
  const quick = dep ? [50, 100, 200, 500] : [10, 20, 50, 100, 200];
  const n = Number(amount);
  const upper = dep ? max : Math.min(max, balance);

  const valid = useMemo(() => {
    if (!Number.isFinite(n) || n < min || n > max) return false;
    if (!dep && n > balance) return false;
    if (dep) return phone.replace(/\D/g, "").length >= 8 || method !== "mobile_money";
    return method === "mobile_money" && !!network && phone.replace(/\D/g, "").length >= 8;
  }, [n, min, max, dep, balance, phone, network, method]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || busy) return;
    setError("");
    setBusy(true);
    try {
      const r = await fetch(`/api/payments/${direction}`, {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": key.current },
        body: JSON.stringify({ amount: n, method: dep ? "card" : method, network, phone }),
      });
      const j = await r.json();
      if (!j.ok) setError(j.error.message);
      else if (j.data.nextAction?.type === "redirect") {
        const { url, accessCode } = j.data.nextAction as { url: string; accessCode?: string };
        // Paystack checkout opens as a popup on this page; only if the script cannot load do we fall back to the hosted page
        if (!accessCode || !(await loadPaystack())) {
          window.location.href = url;
          return;
        }
        const ref = j.data.reference as string;
        new window.PaystackPop!().resumeTransaction(accessCode, {
          onSuccess: async () => {
            setBusy(true);
            const v = await fetch(`/api/payments/verify?reference=${encodeURIComponent(ref)}`).then((x) => x.json()).catch(() => null);
            setResult(v?.ok ? v.data : { status: "processing", reference: ref });
            key.current = crypto.randomUUID();
            setAmount("");
            router.refresh();
            setBusy(false);
          },
          onCancel: () => {
            key.current = crypto.randomUUID();
            setError("Payment window closed. No money was taken. You can try again.");
            setBusy(false);
            router.refresh();
          },
          onError: (e) => { setError(e?.message ?? "Checkout could not open. Please try again."); setBusy(false); },
        });
        return;
      } else {
        setResult(j.data);
        key.current = crypto.randomUUID();
        setAmount("");
        router.refresh();
      }
    } catch {
      setError("Network problem. Please try again.");
    }
    setBusy(false);
  }

  if (result) {
    const Icon = result.status === "succeeded" ? CheckCircle2 : result.status === "failed" || result.status === "cancelled" ? XCircle : Clock;
    const text = ({ succeeded: "Completed", pending: "Pending", processing: "Processing", failed: "Failed", cancelled: "Cancelled" } as Record<string, string>)[result.status] ?? result.status;
    return (
      <div className="pf-done" data-status={result.status}>
        <Icon size={44} strokeWidth={1.6} />
        <h2>{dep ? "Deposit" : "Withdrawal"} {text.toLowerCase()}</h2>
        <p>Reference {result.reference}</p>
        {result.status === "processing" && !dep && <p>Your money is on its way to your mobile money account.</p>}
        {result.failureReason && <p>{result.failureReason}</p>}
        <button className="pf-btn" onClick={() => setResult(null)}>{dep ? "New deposit" : "New withdrawal"}</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="pf">
      {dep ? (
        <>
          <label className="pf-l">Deposit method</label>
          <div className="pf-method one"><span className="on"><Smartphone size={15} /> Mobile Money</span></div>
        </>
      ) : (
        <>
          <label className="pf-l">Select withdrawal method</label>
          <div className="pf-method">
            <button type="button" className={method === "mobile_money" ? "on" : ""} onClick={() => setMethod("mobile_money")}><Smartphone size={15} /> Mobile Money</button>
            <button type="button" className={method === "bank_transfer" ? "on" : ""} onClick={() => setMethod("bank_transfer")}><Landmark size={15} /> Bank Transfer</button>
          </div>
        </>
      )}

      <label className="pf-l">Destination country</label>
      <div className="pf-box strong"><i>{flag}</i> {country_}</div>

      {method === "bank_transfer" && !dep ? (
        <p className="pf-err">Bank transfer withdrawals are not available yet. Please use Mobile Money.</p>
      ) : (
        <>
          <label className="pf-l">{dep ? "Mobile network" : "Select mobile network"}</label>
          <select className="pf-box sel" value={network} onChange={(e) => setNetwork(e.target.value)} required={!dep}>
            {!dep && <option value="">Select mobile network</option>}
            {NETWORKS.map((x) => <option key={x}>{x}</option>)}
          </select>

          <label className="pf-l">Mobile money number {dep && "*"}</label>
          <div className="pf-box gray">
            <Smartphone size={15} />
            <span>{prefix}</span>
            <input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={country === "NG" ? "803 000 0000" : "24 000 0000"} />
          </div>
        </>
      )}

      <div className="pf-row"><label className="pf-l">{dep ? "Deposit" : "Withdrawal"} amount ({currency})</label><span className="pf-min">Min: {symbol} {fmt(min)}</span></div>
      <div className="pf-amount">
        <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} placeholder="0.00" aria-label="Amount" />
        <button type="button" onClick={() => setAmount(String(Math.floor(upper * 100) / 100))}>MAX</button>
      </div>
      <div className="pf-quick">
        {quick.map((q) => (
          <button type="button" key={q} onClick={() => setAmount(String((Number(amount) || 0) + q))}>+{q}</button>
        ))}
      </div>
      <p className="pf-maxnote">Maximum {symbol} {fmt(max)}</p>

      <ol className="pf-rules">
        {dep ? (
          <>
            <li>Minimum deposit is {symbol} {fmt(min)}.</li>
            <li>Maximum per transaction is {symbol} {fmt(max)}.</li>
            <li>Deposit fees: {currency} {fmt((n || 0) * feePct / 100)}.</li>
          </>
        ) : (
          <>
            <li>Minimum withdrawal is {symbol} {fmt(min)}</li>
            <li>Withdrawals are processed automatically after confirmation.</li>
            <li>Funds are sent directly to your selected mobile money account.</li>
          </>
        )}
      </ol>
      {error && <p className="pf-err" role="alert">{error}</p>}
      <button className="pf-btn" disabled={!valid || busy}>{busy ? "Please wait…" : dep ? "TOP UP NOW" : "WITHDRAW NOW"}</button>
    </form>
  );
}
