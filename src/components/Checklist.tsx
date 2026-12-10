"use client";

import { useState } from "react";
import { type Entry, entryViewAmount, num, payerOf } from "@/lib/calc";
import { useStore } from "@/lib/store";
import type { Payer } from "@/lib/types";
import { DoneMark, PayerPicker } from "./ui";

export function ChecklistRow({ e, compact = false }: { e: Entry; compact?: boolean }) {
  const { state, viewKey, setPaid, profile } = useStore();
  const payer = payerOf(state, viewKey, e.key);
  const paid = payer !== null;
  const [open, setOpen] = useState(false);
  const who = payer && payer !== "shared" ? state.persons.find((p) => p.id === payer) : null;
  const amount = entryViewAmount(e, profile, state, viewKey);

  return (
    <div className={`rounded-2xl px-1 py-1 ${paid ? "opacity-70" : ""}`}>
      <div className="flex w-full items-center gap-2 rounded-xl px-1.5 py-1.5 text-left hover:bg-line/50">
        <button
          type="button"
          aria-label={paid ? "Odznacz" : "Odhacz"}
          onClick={() => setPaid(e.key, paid ? null : "shared")}
          className="shrink-0"
        >
          <DoneMark done={paid} />
        </button>
        <button type="button" onClick={() => setOpen((v) => !v)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <span className="text-base leading-none">{e.emoji}</span>
          <span className={`min-w-0 flex-1 truncate text-sm font-medium ${paid ? "line-through" : ""}`}>{e.name}</span>
          {e.day ? <span className="text-[11px] tabular-nums text-muted">{e.day}.</span> : compact ? null : <span className="text-[11px] text-muted">bez dnia</span>}
          {who ? <span className="text-sm leading-none">{who.emoji}</span> : paid ? <span className="text-[11px] text-moss">razem</span> : null}
          <span className="shrink-0 text-sm font-semibold tabular-nums">{num(amount)}</span>
        </button>
      </div>
      {open && (
        <div className="px-2 pb-1">
          <PayerPicker persons={state.persons} value={payer} onChange={(p) => setPaid(e.key, p as Payer | null)} />
        </div>
      )}
    </div>
  );
}
