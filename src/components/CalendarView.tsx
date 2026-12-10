"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { MONTHS, costApplies, costViewAmount, daysInMonth, entryViewAmount, monthEntries, num, payerOf, todayDate } from "@/lib/calc";
import { useStore } from "@/lib/store";
import { ChecklistRow } from "./Checklist";
import { Bar, Card, SectionTitle } from "./ui";

const DOW = ["pn", "wt", "śr", "cz", "pt", "sb", "nd"];

export function CalendarView() {
  const { state, update, view, setView, viewKey, profile } = useStore();
  const [selDay, setSelDay] = useState<number | null>(null);
  const today = todayDate();
  const isThisMonth = today.getFullYear() === view.y && today.getMonth() === view.m;

  const all = monthEntries(state, view.y, view.m).filter((e) => {
    if (profile !== "shared" && !(e.ownerId === "shared" || e.ownerId === profile || e.kind === "occasion")) return false;
    if (e.kind === "cost" && state.costs.find((c) => c.id === e.refId)?.pooled) return false;
    return true;
  });
  const dim = daysInMonth(view.y, view.m);
  const offset = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
  const cells = [...Array(offset).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const total = all.reduce((a, e) => a + entryViewAmount(e, profile, state, viewKey), 0);
  const paidSum = all.filter((e) => payerOf(state, viewKey, e.key)).reduce((a, e) => a + entryViewAmount(e, profile, state, viewKey), 0);
  const bubbles = state.costs.filter((c) => costApplies(c, profile) && !c.pooled && state.categories.some((cat) => cat.id === c.categoryId));
  const listed = (selDay ? all.filter((e) => e.day === selDay) : all).slice().sort((a, b) => (a.day ?? 99) - (b.day ?? 99) || a.name.localeCompare(b.name));
  const shift = (n: number) => {
    const d = new Date(view.y, view.m + n, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
    setSelDay(null);
  };

  const dropOnDay = (day: number, e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    if (!id || id.startsWith("occ:")) return;
    update((d) => {
      const c = d.costs.find((x) => x.id === id);
      if (c) c.dueDay = day;
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <SectionTitle
          right={
            <span className="flex items-center gap-1">
              <button type="button" onClick={() => shift(-1)} className="rounded-full p-1 hover:bg-line" aria-label="Poprzedni miesiąc">
                <ChevronLeft size={16} />
              </button>
              <button type="button" onClick={() => shift(1)} className="rounded-full p-1 hover:bg-line" aria-label="Następny miesiąc">
                <ChevronRight size={16} />
              </button>
            </span>
          }
        >
          {MONTHS[view.m]} {view.y}
        </SectionTitle>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase tracking-wide text-muted">
          {DOW.map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const es = all.filter((e) => e.day === d);
            const isToday = isThisMonth && d === today.getDate();
            return (
              <div
                key={i}
                onClick={() => setSelDay(selDay === d ? null : d)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => dropOnDay(d, e)}
                className={`flex min-h-[72px] cursor-pointer flex-col gap-1 rounded-2xl border p-1 ${selDay === d ? "border-ink bg-line/50" : "border-line bg-paper"}`}
              >
                <span className={`grid size-5 place-items-center rounded-full text-[11px] tabular-nums ${isToday ? "bg-ink font-semibold text-paper" : "text-muted"}`}>{d}</span>
                <div className="flex flex-col gap-0.5">
                  {es.slice(0, 3).map((e) => {
                    const paid = !!payerOf(state, viewKey, e.key);
                    return (
                      <span
                        key={e.key}
                        draggable={e.kind === "cost"}
                        onDragStart={(ev) => {
                          ev.stopPropagation();
                          ev.dataTransfer.setData("text/plain", e.refId);
                        }}
                        title={e.name}
                        className={`truncate rounded-full px-1 text-[10px] leading-4 ${paid ? "bg-moss/30 text-moss" : "bg-moss text-white"}`}
                      >
                        {e.emoji} {num(entryViewAmount(e, profile, state, viewKey))}
                      </span>
                    );
                  })}
                  {es.length > 3 && <span className="text-[10px] text-muted">+{es.length - 3}</span>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-3 rounded-2xl border border-dashed border-ink/15 p-2">
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-muted">Dymki z wydatków — upuść na dzień</div>
          <div className="flex flex-wrap gap-1.5">
            {bubbles.map((c) => (
              <span
                key={c.id}
                draggable
                onDragStart={(ev) => ev.dataTransfer.setData("text/plain", c.id)}
                className="cursor-grab rounded-full border border-ink/15 bg-paper px-2 py-0.5 text-xs active:cursor-grabbing"
                title="Przeciągnij na dzień, żeby ustawić termin"
              >
                {c.emoji} {c.name} <b className="tabular-nums">{num(costViewAmount(c, profile, state, viewKey))}</b>
              </span>
            ))}
            {bubbles.length === 0 && <span className="text-xs text-muted">Najpierw ułóż koszty w kolumnach na Wydatkach.</span>}
          </div>
        </div>
      </Card>

      <Card className="lg:col-span-5">
        <SectionTitle
          right={
            selDay ? (
              <button onClick={() => setSelDay(null)} className="text-sm text-moss hover:underline">
                cały miesiąc
              </button>
            ) : undefined
          }
        >
          {selDay ? `${selDay}.` : "Do zapłaty"}
        </SectionTitle>
        <div className="mb-2 flex justify-between text-sm tabular-nums">
          <span className="text-muted">{num(paidSum)}</span>
          <span>{num(total)}</span>
        </div>
        <Bar value={paidSum} max={total} height={8} />
        <div className="mt-2">
          {listed.map((e) => (
            <ChecklistRow key={e.key} e={e} compact />
          ))}
          {listed.length === 0 && <p className="py-6 text-center text-sm text-muted">Nic tu nie ma.</p>}
        </div>
      </Card>
    </div>
  );
}

export function MiniMonth({ onOpen }: { onOpen: () => void }) {
  const { state, view, viewKey, profile } = useStore();
  const today = todayDate();
  const dim = daysInMonth(view.y, view.m);
  const offset = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
  const cells = [...Array(offset).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  const all = monthEntries(state, view.y, view.m).filter((e) => costAppliesEntry(e, profile));
  return (
    <button onClick={onOpen} className="w-full text-left">
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const es = all.filter((e) => e.day === d);
          const isToday = today.getFullYear() === view.y && today.getMonth() === view.m && d === today.getDate();
          return (
            <div key={i} className="flex min-h-8 flex-col items-center">
              <span className={`text-[10px] tabular-nums ${isToday ? "font-bold text-ink" : "text-muted"}`}>{d}</span>
              <span className="flex gap-0.5">
                {es.slice(0, 3).map((e) => (
                  <span key={e.key} className={`size-1.5 rounded-full ${payerOf(state, viewKey, e.key) ? "opacity-30" : ""}`} style={{ background: e.color }} />
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </button>
  );
}

function costAppliesEntry(e: { ownerId: string; kind: string }, profile: string) {
  if (profile === "shared") return true;
  return e.kind === "occasion" || e.ownerId === "shared" || e.ownerId === profile;
}
