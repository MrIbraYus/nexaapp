const TZ = "Africa/Accra"; // GMT; fixed so server and browser render the same text

const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });

export function formatKickoff(iso: string) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ }).toUpperCase();
  const now = new Date();
  const label = day(d) === day(now) ? "Today" : day(d) === day(new Date(now.getTime() + 86400_000)) ? "Tomorrow" : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: TZ });
  return { time, day: label };
}
