"use client";
import { useState } from "react";

/** The feed's crest URLs go through our own route so they are cached and only allowed hosts are fetched. */
export const crestUrl = (src?: string) => (src ? `/api/teams/logo?url=${encodeURIComponent(src)}` : undefined);

/** Team badge: the crest image, or a clean initials disc when there is none (or it fails to load). */
export function Crest({ short, src, size = 32 }: { short: string; src?: string; size?: number }) {
  const [bad, setBad] = useState(false);
  if (src && !bad) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={crestUrl(src)} alt="" width={size} height={size} loading="lazy" onError={() => setBad(true)} style={{ objectFit: "contain", width: size, height: size }} />;
  }
  return (
    <span className="crest" style={{ width: size, height: size, fontSize: Math.round(size * 0.3) }} aria-hidden>
      {short}
    </span>
  );
}
