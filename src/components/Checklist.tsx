"use client";

import { Check } from "lucide-react";
import { type Entry, isPaid, zl } from "@/lib/calc";
import { useStore } from "@/lib/store";

export function ChecklistRow({ e, compact = false }: { e: Entry; compact?: boolean }) {
  const { state, viewKey, togglePaid } = useStore();
  const paid = isPaid(state, viewKey, e.key);
  const owner = e.ownerId !== "shared" ? state.persons.find((p) => p.id === e.ownerId) : null;
  return (
    <button
      onClick={() => togglePaid(e.key)}
      className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-line/50 ${paid ? "opacity-60" : ""}`}
    >
      <span
        className={`grid size-5 shrink-0 place-items-center rounded-md border-2 transition ${paid ? "border-transparent" : "border-ink/25"}`}
        style={paid ? { background: e.color } : undefined}
      >
        {paid && <Check size={13} strokeWidth={3} className="animate-pop text-white" />}
      </span>
      <span className="w-9 shrink-0 text-center text-xs tabular-nums text-muted">{e.day ? `${e.day}.` : "—"}</span>
      <span className="text-base">{e.emoji}</span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-sm font-medium ${paid ? "line-through" : ""}`}>{e.name}</span>
        {!compact && (
          <span className="flex gap-1.5 text-[11px] text-muted">
            <span style={{ color: e.color }}>{e.label}</span>
            {owner && <span style={{ color: owner.color }}>· {owner.name}</span>}
            {e.kind === "occasion" && <span>· prezenty / wydatki</span>}
          </span>
        )}
      </span>
      <span className="shrink-0 text-sm font-semibold tabular-nums">{zl(e.amount)}</span>
    </button>
  );
}
