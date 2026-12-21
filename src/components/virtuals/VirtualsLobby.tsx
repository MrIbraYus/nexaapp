"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CircleHelp, Play, Trophy } from "lucide-react";
import { HUE, SLIDES, TILES, VIRTUALS, bySlug } from "@/lib/virtuals";

export function VirtualsLobby({ loggedIn }: { loggedIn: boolean }) {
  const [slide, setSlide] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % SLIDES.length), 5000);
    return () => clearInterval(t);
  }, []);
  const SLIDE_GAME = ["instant-world-cup", "instant-african-cup", "instant-basketball", "instant-football"];
  const go = (slug: string) => router.push(`/virtual/${slug}`);

  const s = SLIDES[slide];
  return (
    <div className="vt">
      <header className="vt-head">
        <span className="vt-head-sp" />
        <h1>Virtuals</h1>
        {loggedIn ? (
          <span className="vt-head-sp" />
        ) : (
          <div className="vt-auth">
            <Link href="/register">Register</Link>
            <span>|</span>
            <Link href="/login">Login</Link>
          </div>
        )}
      </header>

      <div className="vt-in">
        <div className="vt-now">
          <b>PLAY NOW</b>
          <CircleHelp size={16} strokeWidth={1.8} aria-hidden />
        </div>

        <button type="button" className="vt-banner" onClick={() => go(SLIDE_GAME[slide])} style={{ background: `linear-gradient(to right, ${HUE[s.from]}, ${HUE[s.to]})` }}>
          <Trophy className="vt-banner-ic" strokeWidth={1} aria-hidden />
          <span className="vt-banner-tx">
            <b>{s.title}</b>
            <i>{s.cta}</i>
          </span>
        </button>
        <div className="vt-dots">
          {SLIDES.map((_, i) => (
            <button key={i} type="button" aria-label={`Slide ${i + 1}`} className={i === slide ? "on" : ""} onClick={() => setSlide(i)} />
          ))}
        </div>

        <div className="vt-tiles">
          {TILES.map((slug) => {
            const g = bySlug(slug);
            const Icon = g.icon;
            return (
              <button key={slug} type="button" className="vt-tile" onClick={() => go(slug)} style={{ background: `linear-gradient(to bottom right, ${HUE[g.from]}, ${HUE[g.to]})` }}>
                <Icon className="vt-tile-ic" strokeWidth={1.4} aria-hidden />
                <b>{g.title}</b>
              </button>
            );
          })}
        </div>

        <div className="vt-grid">
          {VIRTUALS.map((g) => {
            const Icon = g.icon;
            return (
              <button key={g.slug} type="button" className="vt-card" onClick={() => go(g.slug)}>
                <span className="vt-card-top">
                  <Play size={10} fill="currentColor" strokeWidth={2} aria-hidden /> {g.badge}
                </span>
                <span className="vt-card-body" style={{ background: `linear-gradient(to right, ${HUE[g.from]}, ${HUE[g.to]})` }}>
                  <span className="vt-card-tx">
                    <b>{g.title}</b>
                    <em>
                      <Play size={10} fill="currentColor" strokeWidth={2} aria-hidden /> Play
                    </em>
                  </span>
                  <Icon className="vt-card-ic" strokeWidth={1.5} aria-hidden />
                </span>
              </button>
            );
          })}
        </div>
      </div>

    </div>
  );
}
