"use client";

import { usePathname } from "next/navigation";
import { Ticket } from "lucide-react";
import { SupportChat } from "@/components/SupportChat";
import { useSlip } from "@/lib/slip";

export function FloatingButtons() {
  const selections = useSlip((s) => s.items.length);
  const setOpen = useSlip((s) => s.setOpen);
  // the virtual games have their own slip, and these buttons would sit on top of it
  if (usePathname().startsWith("/virtual")) return null;
  return (
    <>
      <SupportChat />
      <button className="fab" aria-label={`Open bet slip, ${selections} selections`} onClick={() => setOpen(true)}>
        <Ticket size={32} strokeWidth={2} className="fab-ico" aria-hidden />
        <span className="count">{selections}</span>
      </button>
    </>
  );
}
