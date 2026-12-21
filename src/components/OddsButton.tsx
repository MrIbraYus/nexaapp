"use client";

import { useSlip, type Selection } from "@/lib/slip";
import { formatOdds } from "@/lib/odds";

type Props = {
  sel: Selection;
  label?: string;
  variant?: "mint" | "card" | "dark";
};

export function OddsButton({ sel, label, variant = "card" }: Props) {
  const toggle = useSlip((s) => s.toggle);
  const active = useSlip((s) => s.items.some((i) => i.id === sel.id));
  return (
    <button
      type="button"
      className={`ob ob-${variant} ${active ? "is-on" : ""}`}
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(sel);
      }}
    >
      {label !== undefined && <span className="ob-l">{label}</span>}
      <span className="ob-v">{formatOdds(sel.odds)}</span>
    </button>
  );
}
