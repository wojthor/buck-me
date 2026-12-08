"use client";

import { useState } from "react";
import { MONTHS, daysInMonth, isPaid, monthEntries, todayDate, zl } from "@/lib/calc";
import { useStore } from "@/lib/store";
import { ChecklistRow } from "./Checklist";
import { Bar, Card, SectionTitle } from "./ui";

const DOW = ["pn", "wt", "śr", "cz", "pt", "sb", "nd"];

export function CalendarView() {
  const { state, view, viewKey, togglePaid } = useStore();
  const [selDay, setSelDay] = useState<number | null>(null);
  const [who, setWho] = useState("all");
  const today = todayDate();
  const isThisMonth = today.getFullYear() === view.y && today.getMonth() === view.m;

  const all = monthEntries(state, view.y, view.m).filter((e) => who === "all" || e.ownerId === who);
  const dim = daysInMonth(view.y, view.m);
  const offset = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
  const cells = [...Array(offset).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const total = all.reduce((a, e) => a + e.amount, 0);
  const paid = all.filter((e) => isPaid(state, viewKey, e.key)).reduce((a, e) => a + e.amount, 0);
  const listed = selDay ? all.filter((e) => e.day === selDay) : all;
  const undated = listed.filter((e) => !e.day);
  const dated = listed.filter((e) => e.day);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <SectionTitle
          right={
            <select value={who} onChange={(e) => setWho(e.target.value)} className="rounded-lg border border-line bg-card px-2 py-1 text-sm">
              <option value="all">Wszystkie</option>
              <option value="shared">Wspólne</option>
              {state.persons.map((p) => (
                <option key={p.id} value={p.id}>
                  Własne: {p.name}
                </option>
              ))}
            </select>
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
            const allPaid = es.length > 0 && es.every((e) => isPaid(state, viewKey, e.key));
            const isToday = isThisMonth && d === today.getDate();
            const overdue = isThisMonth && d < today.getDate() && es.some((e) => !isPaid(state, viewKey, e.key));
            return (
              <button
                key={i}
                onClick={() => setSelDay(selDay === d ? null : d)}
                className={`flex min-h-[62px] flex-col gap-0.5 rounded-lg border p-1 text-left transition sm:min-h-[78px] ${
                  selDay === d ? "border-ink bg-line/60" : "border-line bg-paper hover:border-ink/30"
                } ${overdue ? "ring-1 ring-clay/60" : ""}`}
              >
                <span
                  className={`grid size-5 place-items-center rounded-full text-[11px] tabular-nums ${isToday ? "bg-ink font-semibold text-paper" : "text-muted"}`}
                >
                  {d}
                </span>
                <span className="flex flex-wrap gap-0.5">
                  {es.slice(0, 4).map((e) => (
                    <span
                      key={e.key}
                      title={`${e.name} – ${zl(e.amount)}`}
                      className={`text-[13px] leading-none ${isPaid(state, viewKey, e.key) ? "opacity-35 grayscale" : ""}`}
                    >
                      {e.emoji}
                    </span>
                  ))}
                  {es.length > 4 && <span className="text-[10px] text-muted">+{es.length - 4}</span>}
                </span>
                {es.length > 0 && (
                  <span className={`mt-auto hidden text-[10px] font-medium tabular-nums sm:block ${allPaid ? "text-moss" : ""}`}>
                    {allPaid ? "✓ " : ""}
                    {zl(es.reduce((a, e) => a + e.amount, 0))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted">
          Kliknij dzień, by zawęzić checklistę. Czerwona obwódka = minął termin, a coś nie jest odhaczone.
        </p>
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
          Checklista {selDay ? `– ${selDay}.` : ""}
        </SectionTitle>
        <div className="mb-1 flex justify-between text-sm">
          <span className="text-muted">opłacone</span>
          <span className="font-semibold tabular-nums">
            {zl(paid)} / {zl(total)}
          </span>
        </div>
        <Bar value={paid} max={total} height={12} />
        <div className="mt-3 space-y-0.5">
          {dated.map((e) => (
            <ChecklistRow key={e.key} e={e} />
          ))}
          {undated.length > 0 && (
            <>
              <div className="px-2.5 pt-3 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted">W ciągu miesiąca</div>
              {undated.map((e) => (
                <ChecklistRow key={e.key} e={e} />
              ))}
            </>
          )}
          {listed.length === 0 && <p className="py-6 text-center text-sm text-muted">Nic do zapłaty tego dnia.</p>}
        </div>
        {listed.length > 0 && (
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => listed.filter((e) => !isPaid(state, viewKey, e.key)).forEach((e) => togglePaid(e.key))}
              className="text-xs text-muted hover:text-ink"
            >
              Zaznacz wszystkie
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}
