"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Headset, Send, X } from "lucide-react";

/** Instant FAQ answers (not a live agent). Edit the answers here; keep them true to how the site works. */
const FAQ: { q: string; a: string; keys: string[] }[] = [
  {
    q: "How do I deposit?",
    a: "Sign in, open Account and choose Deposit. Enter an amount and continue to the secure Paystack page, where you can pay by mobile money, card or bank transfer. Your balance updates as soon as Paystack confirms the payment. Never send money to details shared in this chat.",
    keys: ["deposit", "add money", "top up", "fund", "paystack", "pay in"],
  },
  {
    q: "My deposit has not arrived",
    a: "Wait a few minutes and open Transactions: a payment that is still being confirmed shows as pending and is credited automatically once Paystack confirms it. If it stays pending or shows failed, contact customer service with your account email and the payment reference (it starts with VX-). Do not pay again until you have checked.",
    keys: ["not arrived", "not received", "missing", "pending", "didn't", "did not", "not credited", "delay"],
  },
  {
    q: "How do I withdraw?",
    a: "Open Account and choose Withdraw, enter the amount and your mobile money details. The amount is held from your balance straight away and sent to your wallet, and it is returned to your balance if the transfer fails. Withdrawals go to the account you enter, so check the number carefully.",
    keys: ["withdraw", "cash out", "payout", "send money out"],
  },
  {
    q: "I forgot my password",
    a: "Automatic reset emails are not available yet. Please contact customer service from this chat with your account email and we will help you regain access. Never share your password or any one-time codes with anyone.",
    keys: ["password", "forgot", "reset", "can't log", "cannot log", "login", "log in", "locked"],
  },
  {
    q: "How do I create an account?",
    a: "Tap Sign up, enter your name, email, country (Ghana or Nigeria), phone number and a password, then create the account. After that, go to the login page and sign in with your email and password. Your wallet uses your country's currency.",
    keys: ["create account", "sign up", "signup", "register", "new account", "join"],
  },
  {
    q: "How do I place a sports bet?",
    a: "Pick a match from Sports or the home page and tap an odds button to add it to your bet slip. Open the slip, enter your stake and confirm. You need enough balance for the stake. Your bet then appears under Open Bets.",
    keys: ["place", "bet slip", "stake", "how to bet", "odds", "betting"],
  },
  {
    q: "Where can I check my bets?",
    a: "Tap Open Bets in the bottom bar for bets that are still running, or Account then Sports Bet History for settled ones. Each bet shows its selections, stake and result.",
    keys: ["my bets", "check my bet", "history", "open bets", "settled", "result", "won", "lost"],
  },
  {
    q: "How do I contact a person?",
    a: "Use Contact Customer Service below to reach the team. Include your account email and, for payments, the payment reference. Replies are not instant, and we will never ask for your password, PIN or one-time codes.",
    keys: ["person", "agent", "human", "contact", "call", "speak", "talk", "support team"],
  },
];

const FALLBACK =
  "I could not find an answer to that. Choose one of the topics above, or use Contact Customer Service below so a person can look at it. Please do not share passwords, PINs or one-time codes.";

type Msg = { from: "me" | "bot"; text: string };

function answer(text: string): string {
  const t = text.toLowerCase();
  let best: { a: string; score: number } | null = null;
  for (const f of FAQ) {
    const score = f.keys.reduce((n, k) => (t.includes(k) ? n + k.length : n), 0);
    if (score > 0 && (!best || score > best.score)) best = { a: f.a, score };
  }
  return best?.a ?? FALLBACK;
}

export function SupportChat() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) body.current?.scrollTo({ top: body.current.scrollHeight, behavior: "smooth" });
  }, [msgs, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // page behind does not scroll while the chat is open
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  function ask(q: string, a?: string) {
    const text = q.trim();
    if (!text) return;
    setMsgs((m) => [...m, { from: "me", text }, { from: "bot", text: a ?? answer(text) }]);
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    ask(draft);
    setDraft("");
  }

  return (
    <>
      <button type="button" className="support" aria-label="Open customer support chat" onClick={() => setOpen(true)}>
        <Headset size={19} strokeWidth={2} />
        Support
      </button>

      {open && (
        <div className="sc-wrap" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <section className="sc" role="dialog" aria-modal="true" aria-label="BetVexa Support">
            <header className="sc-head">
              <Headset size={22} strokeWidth={2} className="sc-hic" />
              <div>
                <h2>BetVexa Support</h2>
                <p>Instant FAQ answers · Not a live agent</p>
              </div>
              <button type="button" aria-label="Close support chat" onClick={() => setOpen(false)}>
                <X size={20} />
              </button>
            </header>

            <div className="sc-body" ref={body}>
              <p className="sc-bubble bot">
                Hi! I can help with deposits, withdrawals, accounts and bets. Choose a topic or type a question. Do not share passwords, PINs or one-time codes.
              </p>
              <div className="sc-chips">
                {FAQ.map((f) => (
                  <button key={f.q} type="button" onClick={() => ask(f.q, f.a)}>
                    {f.q}
                  </button>
                ))}
              </div>
              {msgs.map((m, i) => (
                <div key={i} className={`sc-bubble ${m.from}`}>
                  <b>{m.from === "me" ? "You" : "FAQ assistant"}</b>
                  <span>{m.text}</span>
                </div>
              ))}
            </div>

            <form className="sc-foot" onSubmit={send}>
              <div>
                <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask about BetVexa…" maxLength={200} aria-label="Your question" />
                <button type="submit" aria-label="Send" disabled={!draft.trim()}>
                  <Send size={18} />
                </button>
              </div>
              <Link href="/support" onClick={() => setOpen(false)}>Contact Customer Service</Link>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
