"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, Timer } from "lucide-react";
import { mmss, useBalance } from "./useWallet";
import { VirtualSlip, type SlipSel } from "./VirtualSlip";
import { LiveMatch, TeamBadge } from "./LiveMatch";
import { DogTrack, Jacket } from "./DogTrack";
import { LiveBasket } from "./LiveBasket";
import { SoundToggle } from "./SoundToggle";
import { sfx } from "./sfx";

type Opt = { key: string; label: string; odds: number };
type Mkt = { id: string; name: string; options: Opt[] };
type Ev = { idx: number; kind: string; title: string; home?: string; away?: string; markets: Mkt[] };
type Res = { idx: number; summary: string; winners: Record<string, string>; goals?: { t: number; s: 0 | 1 }[]; pts?: [number, number]; order?: number[]; path?: { h: number[]; a: number[] }; twist?: boolean };
type Pack = { round: number; events: Ev[]; results: Res[] };
type Data = { history: { round: number; win: number }[] | null; now: number; round: number; closesAt: number; cycle: number; next: { round: number; events: Ev[] }; live: (Pack & { startedAt: number; endsAt: number }) | null; last: Pack | null };
type Sel = SlipSel;


export function RoundGame({ game, loggedIn, currency }: { game: { slug: string; title: string; blurb: string }; loggedIn: boolean; currency: string }) {
  const router = useRouter();
  const [d, setD] = useState<Data | null>(null);
  const [skew, setSkew] = useState(0);
  const [clock, setClock] = useState(Date.now());
  const [tab, setTab] = useState<"next" | "live" | "results">("next");
  const [sels, setSels] = useState<Sel[]>([]);
  const [type, setType] = useState<"single" | "multiple">("single");
  const [stake, setStake] = useState("10");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [receipt, setReceipt] = useState<string[] | null>(null);
  const [slipOpen, setSlipOpen] = useState(false);
  const { bal, refresh } = useBalance(loggedIn);
  const roundRef = useRef(0);
  const lastLoad = useRef(0);

  const load = useCallback(async () => {
    const r = await fetch(`/api/virtuals/round?slug=${game.slug}`, { cache: "no-store" }).then((x) => x.json()).catch(() => null);
    if (!r?.ok) return;
    const nd: Data = r.data;
    setSkew(nd.now - Date.now());
    if (roundRef.current && roundRef.current !== nd.round) { setSels([]); void refresh(); }
    roundRef.current = nd.round;
    setD(nd);
  }, [game.slug, refresh]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now() + skew), 250);
    return () => clearInterval(t);
  }, [skew]);
  // a new round starts the moment the clock passes the end of this one
  useEffect(() => {
    if (!d) return;
    // every clock tick re-runs this effect, so throttle with a timestamp instead of a timeout
    if (clock >= d.closesAt && Date.now() - lastLoad.current > 800) { lastLoad.current = Date.now(); void load(); }
  }, [clock, d, load]);

  if (!d) return (
    <div className="vg"><div className="vg-in" aria-busy="true" aria-label="Loading the round">
      <div className="vg-sk" style={{ height: 28, width: "60%" }} />
      <div className="vg-sk" style={{ height: 64, margin: ".75rem -.75rem 0", borderRadius: 0 }} />
      {[0, 1, 2, 3].map((i) => <div key={i} className="vg-sk" style={{ height: 110, marginTop: ".75rem" }} />)}
    </div></div>
  );

  const open = clock < d.closesAt - 1500;
  const left = d.closesAt - clock;
  // the round is played over the first part of the cycle, then held at full time for a few seconds
  const hold = Math.min(6000, d.cycle * 0.1);
  const since = clock - (d.closesAt - d.cycle);
  const p = Math.min(1, Math.max(0, since / (d.cycle - hold)));
  const kickoff = since < 3500;

  const toggle = (ev: Ev, m: Mkt, o: Opt) => {
    if (!open) return;
    setSels((cur) => {
      const same = cur.find((s) => s.idx === ev.idx && s.market === m.id && s.key === o.key);
      const rest = cur.filter((s) => !(s.idx === ev.idx && s.market === m.id));
      if (same) return rest;
      const label = ev.kind === "dogs" ? o.label : m.id === "1X2" ? (o.key === "1" ? ev.home! : o.key === "2" ? ev.away! : "Draw") : o.label;
      return [...rest, { idx: ev.idx, market: m.id, key: o.key, odds: o.odds, label, title: ev.title }];
    });
  };

  const stakeN = Number(stake) || 0;

  async function place() {
    if (!loggedIn) return router.push("/login");
    setBusy(true); setMsg("");
    const r = await fetch("/api/virtuals/bet", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: game.slug, round: d!.round, type, stake: stakeN, selections: sels.map((x) => ({ idx: x.idx, market: x.market, key: x.key })) }) }).then((x) => x.json()).catch(() => null);
    setBusy(false);
    if (r?.ok) { sfx.place(); setReceipt(r.data.map((b: { code: string }) => b.code)); setSels([]); setSlipOpen(false); void refresh(); router.refresh(); }
    else setMsg(r?.error?.message ?? "Network problem. Please try again.");
  }

  const mixed = game.slug === "instant-virtuals";
  const sectionOf = (evs: Ev[], ev: Ev) =>
    mixed && evs.findIndex((e) => e.kind === ev.kind) === evs.indexOf(ev) ? <h2 className="vg-sec">{ev.kind === "football" ? "Football" : ev.kind === "basketball" ? "Basketball" : "Dog racing"}</h2> : null;
  const names = (ev: Ev) => (ev.kind === "dogs" ? [] : [ev.home!, ev.away!]);
  const score = (r: Res, f: number): [number, number] =>
    r.goals ? [r.goals.filter((g) => g.s === 0 && g.t <= f).length, r.goals.filter((g) => g.s === 1 && g.t <= f).length]
    : r.path ? [r.path.h[Math.min(48, Math.floor(f * 48))], r.path.a[Math.min(48, Math.floor(f * 48))]] : [0, 0];

  const nextList = d.next.events.map((ev) => (
    <div key={ev.idx}>{sectionOf(d.next.events, ev)}<section className="vg-ev">
      <header>{ev.kind === "dogs" ? <b>Dog race</b> : <b className="vg-ttl"><TeamBadge name={ev.home!} size={20} />{ev.home}<i>vs</i><TeamBadge name={ev.away!} size={20} />{ev.away}</b>}</header>
      {ev.markets.map((m) => (
        <div key={m.id} className="vg-mkt">
          <small>{m.name}</small>
          <div className={`vg-opts n${m.options.length > 3 ? 3 : m.options.length}`}>
            {m.options.map((o) => {
              const on = sels.some((x) => x.idx === ev.idx && x.market === m.id && x.key === o.key);
              return (
                <button key={o.key} type="button" disabled={!open} className={`vg-opt${on ? " on" : ""}`} onClick={() => toggle(ev, m, o)}>
                  <span className="vg-ol">{ev.kind === "dogs" && <Jacket n={Number(o.key)} size={18} />}<em>{ev.kind === "dogs" ? o.label.replace(/^\d+\.\s*/, "") : o.label}</em></span><b>{o.odds.toFixed(2)}</b>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </section></div>
  ));

  const table = (pack: Pack, f: number, finished: boolean) => (
    <div className="vg-tbl">
      <div className="vg-th"><span>Match</span><span>{finished ? "FT" : "Score"}</span></div>
      {pack.events.map((ev) => {
        const r = pack.results.find((x) => x.idx === ev.idx)!;
        const sec = sectionOf(pack.events, ev);
        if (ev.kind === "dogs") {
          const dogs = ev.markets[0].options.map((o, i) => ({ n: i + 1, name: o.label.replace(/^\d+\.\s*/, "") }));
          return (
            <div key={ev.idx}>
              {sec}
              <div className={`vg-race${!finished && f < 1 ? " on" : ""}`}>
                {!finished && <em className="vg-st">{f < 0.72 ? <><i className="vg-dot" />RACING</> : f < 1 ? <><i className="vg-dot" />PHOTO FINISH</> : "FINISHED"}</em>}
                <DogTrack dogs={dogs} order={r.order ?? []} f={f} finished={finished} seed={pack.round} twist={r.twist} />
              </div>
            </div>
          );
        }
        const [h, a] = finished ? (r.summary.split(" - ").map(Number) as [number, number]) : score(r, f);
        const [nh, na] = names(ev);
        const mins = Math.min(90, Math.floor(f * 90));
        const status = finished ? "FT" : ev.kind === "basketball" ? (f >= 1 ? "FT" : `Q${Math.min(4, Math.floor(f * 4) + 1)}`) : f >= 1 ? "FT" : mins === 45 ? "HT" : `${Math.max(1, mins)}'`;
        const going = !finished && f < 1;
        if (ev.kind === "football" && !finished)
          return <div key={`${pack.round}:${ev.idx}`}>{sec}<LiveMatch home={nh} away={na} goals={r.goals ?? []} f={f} h={h} a={a} status={status} going={going} /></div>;
        if (ev.kind === "basketball" && !finished)
          return <div key={`${pack.round}:${ev.idx}`}>{sec}<LiveBasket home={nh} away={na} f={f} h={h} a={a} going={going} /></div>;
        return (
          <div key={ev.idx}>{sec}<div className={`vg-row${going ? " on" : ""}`}>
            <div className="vg-row-t">
              <span><TeamBadge name={nh} size={22} />{nh}</span><span><TeamBadge name={na} size={22} />{na}</span>
            </div>
            <div className={finished ? "fin" : "liv"}><span key={`h${h}`} className="vg-sc">{h}</span><span key={`a${a}`} className="vg-sc">{a}</span></div>
          </div></div>
        );
      })}
    </div>
  );

  return (
    <div className="vg">
      <div className="vg-in">
        <div className="vg-top">
          <Link href="/virtual" className="vg-back" aria-label="Back to Virtuals"><ChevronLeft size={22} /></Link>
          <h1>{game.title}</h1>
          <SoundToggle /><span className={`vg-pill${open ? "" : " shut"}`}><Timer size={14} /> {mmss(left)}</span>
        </div>
        {(() => {
          const rn = tab === "next" ? d.next.round : tab === "live" ? d.live?.round : d.last?.round;
          const st = tab === "next" ? (open ? "Betting open" : "Betting closed") : tab === "live" ? (p >= 1 ? "Full time" : "In play") : "Finished";
          const live = tab === "live" && p < 1;
          return (
            <div className="vg-bar">
              <div><small>ROUND</small><b>#{rn ?? "—"}</b></div>
              <span className={`vg-chip${tab === "next" ? (open ? " open" : " shut") : live ? " live" : ""}`}>{live && <i className="vg-dot" />}{st}</span>
            </div>
          );
        })()}
        <div className="vg-tabs">
          {([["next", "Next Round"], ["live", "Live"], ["results", "Results"]] as const).map(([k, l]) => (
            <button key={k} type="button" className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>

        {tab === "next" && nextList}
        {tab === "live" && (d.live ? <>{kickoff && <div className="vg-kick">KICK-OFF</div>}{table(d.live, p, false)}</> : <p className="vg-wait">The first round is being played next cycle.</p>)}
        {tab === "results" && (d.last ? <>{d.history && <div className="vg-hist"><small>Last winners</small><div>{d.history.map((x) => <Jacket key={x.round} n={x.win} size={26} />)}</div></div>}{table(d.last, 1, true)}</> : <p className="vg-wait">No finished rounds yet.</p>)}

        <p className="vg-note">Prices include a 6% house margin. Results are decided by the server before betting closes and cannot be changed by any bet.</p>
      </div>

      {tab === "next" && (
        <VirtualSlip sels={sels} open={slipOpen} setOpen={setSlipOpen} type={type} setType={setType} stake={stake} setStake={setStake}
          remove={(x) => setSels((c) => c.filter((y) => !(y.idx === x.idx && y.market === x.market)))} clear={() => setSels([])}
          currency={currency} balance={bal === null ? null : bal / 100} loggedIn={loggedIn} roundOpen={open}
          busy={busy} msg={msg} receipt={receipt} closeReceipt={() => setReceipt(null)} onPlace={place} min={currency === "₦" ? 100 : 1} max={currency === "₦" ? 1000000 : 10000} />
      )}
    </div>
  );
}
