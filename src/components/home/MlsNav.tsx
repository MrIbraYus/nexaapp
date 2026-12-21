import Link from "next/link";

/** The "MLS · Teams · Standings · About" strip that sits under the sports board on the home page. */
export function MlsNav() {
  return (
    <nav className="mls-nav" aria-label="MLS coverage">
      <b>MLS</b>
      <Link href="/teams">Teams</Link>
      <Link href="/standings">Standings</Link>
      <Link href="/about" className="mute">About</Link>
    </nav>
  );
}
