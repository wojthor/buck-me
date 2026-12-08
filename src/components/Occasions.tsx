"use client";

import { Pencil, PiggyBank, Plus } from "lucide-react";
import { useState } from "react";
import {
  MONTHS,
  fmtDate,
  iso,
  monthKey,
  nextOccurrence,
  occasionSchedule,
  occasionStatus,
  todayDate,
  uid,
  zl,
} from "@/lib/calc";
import { useStore } from "@/lib/store";
import type { Occasion, OccasionKind } from "@/lib/types";
import { Bar, Btn, Card, Chip, EditModal, SectionTitle, Stat, type FieldDef } from "./ui";

const KINDS: Record<OccasionKind, { label: string; color: string }> = {
  urodziny: { label: "urodziny", color: "#db2777" },
  swieta: { label: "święta", color: "#1f6f4a" },
  rocznica: { label: "rocznica", color: "#7c3aed" },
  wydarzenie: { label: "wydarzenie", color: "#b45309" },
};

const PRESETS: Partial<Occasion>[] = [
  { name: "Boże Narodzenie", emoji: "🎄", kind: "swieta", month: 12, day: 24 },
  { name: "Wielkanoc", emoji: "🐣", kind: "swieta", month: 4, day: 5, movable: "easter" },
  { name: "Mikołajki", emoji: "🎅", kind: "swieta", month: 12, day: 6 },
  { name: "Walentynki", emoji: "💌", kind: "swieta", month: 2, day: 14 },
  { name: "Dzień Matki", emoji: "💐", kind: "swieta", month: 5, day: 26 },
  { name: "Dzień Ojca", emoji: "👔", kind: "swieta", month: 6, day: 23 },
  { name: "Dzień Dziecka", emoji: "🧸", kind: "swieta", month: 6, day: 1 },
  { name: "Urodziny", emoji: "🎂", kind: "urodziny" },
  { name: "Imieniny", emoji: "🌷", kind: "urodziny" },
  { name: "Rocznica", emoji: "💞", kind: "rocznica" },
];

const fields: FieldDef[] = [
  { key: "emoji", label: "Ikonka", type: "text", half: true },
  { key: "name", label: "Nazwa", type: "text", half: true, placeholder: "np. Urodziny Kasi" },
  {
    key: "kind",
    label: "Rodzaj",
    type: "select",
    half: true,
    options: Object.entries(KINDS).map(([k, v]) => ({ value: k, label: v.label })),
  },
  { key: "yearly", label: "Powtarza się co roku", type: "checkbox", half: true },
  { key: "movable", label: "Data ruchoma (Wielkanoc – liczona automatycznie)", type: "checkbox", showIf: (v) => !!v.yearly },
  { key: "day", label: "Dzień", type: "number", half: true, showIf: (v) => !v.movable },
  {
    key: "month",
    label: "Miesiąc",
    type: "select",
    half: true,
    options: MONTHS.map((m, i) => ({ value: String(i + 1), label: m })),
    showIf: (v) => !v.movable,
  },
  { key: "year", label: "Rok", type: "number", showIf: (v) => !v.yearly },
  { key: "budget", label: "Budżet na tę okazję (zł)", type: "number", half: true, hint: "prezenty, wyjście, wyjazd…" },
  { key: "saved", label: "Już odłożone (zł)", type: "number", half: true },
];

export function Occasions() {
  const { state, update } = useStore();
  const today = todayDate();
  const [edit, setEdit] = useState<Partial<Occasion> | null>(null);

  const rows = state.occasions
    .map((o) => ({ o, st: occasionStatus(o, today) }))
    .sort((a, b) => (a.st.date ? a.st.days : 1e9) - (b.st.date ? b.st.days : 1e9));
  const thisMonth = rows.reduce((a, r) => a + r.st.leftThisMonth, 0);
  const monthTarget = rows.reduce((a, r) => a + r.st.monthTarget, 0);
  const yearly = state.occasions.filter((o) => o.yearly).reduce((a, o) => a + o.budget, 0);
  const schedule = occasionSchedule(state.occasions, today, 12);
  const maxMonth = Math.max(1, ...schedule.map((m) => m.total));
  const colorOf = (id: string) => KINDS[state.occasions.find((o) => o.id === id)?.kind ?? "wydarzenie"].color;

  const contribute = (id: string, amount: number) =>
    update((d) => {
      const o = d.occasions.find((x) => x.id === id);
      if (!o) return;
      const st = occasionStatus(o, today);
      if (!st.date) return;
      o.saved = Math.round((st.saved + amount) * 100) / 100;
      o.savedFor = iso(st.date);
      o.savedMonth = { key: monthKey(today.getFullYear(), today.getMonth()), amount: st.savedThisMonth + amount };
    });

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Odłóżcie w tym miesiącu" value={zl(thisMonth)} accent="var(--color-clay)" sub={`plan na ${MONTHS[today.getMonth()]}: ${zl(monthTarget)}`} />
          <Stat label="Okazji w roku" value={String(state.occasions.length)} />
          <Stat label="Budżet roczny" value={zl(yearly)} sub="okazje cykliczne" />
          <Stat label="Równo co miesiąc" value={zl(yearly / 12)} sub="gdyby rozłożyć idealnie" />
        </div>
        <div className="mt-6">
          <div className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">Plan odkładania – kolejne 12 miesięcy</div>
          <div className="flex h-40 items-end gap-1.5">
            {schedule.map((m, i) => (
              <div key={m.key} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] tabular-nums text-muted opacity-0 transition group-hover:opacity-100 sm:opacity-100">
                  {m.total > 0 ? Math.round(m.total) : ""}
                </span>
                <div className="flex w-full flex-col-reverse overflow-hidden rounded-md" style={{ height: `${(m.total / maxMonth) * 100}%`, minHeight: m.total ? 3 : 0 }}>
                  {m.parts.map((p) => (
                    <div
                      key={p.id}
                      title={`${state.occasions.find((o) => o.id === p.id)?.name}: ${zl(p.amount)}`}
                      style={{ height: `${(p.amount / m.total) * 100}%`, background: colorOf(p.id), opacity: i === 0 ? 1 : 0.75 }}
                      className="w-full border-t border-card/60"
                    />
                  ))}
                </div>
                <span className={`text-[11px] ${i === 0 ? "font-semibold" : "text-muted"}`}>{m.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">
            Każda okazja jest liczona osobno pod swoją datę: im bliżej terminu, tym większa miesięczna kwota. Po okazji zbieranie na kolejny rok startuje od nowa – rozłożone już na 12 miesięcy.
          </p>
        </div>
      </Card>

      <SectionTitle
        right={
          <Btn variant="primary" onClick={() => setEdit({ emoji: "🎁", kind: "urodziny", yearly: true, month: today.getMonth() + 1, day: 1, budget: 200, saved: 0 })}>
            <Plus size={16} /> Dodaj okazję
          </Btn>
        }
      >
        Okazje i wydarzenia
      </SectionTitle>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ o, st }) => {
          const k = KINDS[o.kind];
          const done = st.saved >= o.budget && o.budget > 0;
          return (
            <div key={o.id} className={`rounded-2xl border border-line bg-card p-4 ${!st.date ? "opacity-50" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-11 place-items-center rounded-xl text-2xl" style={{ background: `${k.color}17` }}>
                    {o.emoji}
                  </span>
                  <div>
                    <div className="font-display font-semibold leading-tight">{o.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                      <Chip color={k.color}>{k.label}</Chip>
                      {st.date ? (
                        <span>
                          {fmtDate(st.date)} {st.date.getFullYear() !== today.getFullYear() && st.date.getFullYear()}
                        </span>
                      ) : (
                        <span>minęło</span>
                      )}
                    </div>
                  </div>
                </div>
                <button onClick={() => setEdit({ ...o, saved: st.saved })} className="rounded-lg p-1.5 text-muted hover:bg-line" aria-label="Edytuj">
                  <Pencil size={14} />
                </button>
              </div>

              {st.date && (
                <>
                  <div className="mt-3 flex items-baseline justify-between">
                    <span className={`font-display text-2xl font-semibold tabular-nums ${st.days <= 14 ? "text-clay" : ""}`}>
                      {st.days === 0 ? "dziś!" : `${st.days} dni`}
                    </span>
                    <span className="text-sm tabular-nums text-muted">
                      {zl(st.saved)} / <b className="text-ink">{zl(o.budget)}</b>
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <Bar value={st.saved} max={o.budget} color={k.color} height={10} />
                  </div>
                  <div className="mt-2.5 text-xs text-muted">
                    {done ? (
                      <span className="text-moss">Uzbierane w całości ✓</span>
                    ) : (
                      <>
                        Brakuje <b className="text-ink">{zl(st.remaining)}</b> ·{" "}
                        {st.months === 1 ? "trzeba mieć w tym miesiącu" : `${st.months} mies. po ${zl(st.monthTarget)}`}
                      </>
                    )}
                    {st.stale > 0 && <div className="mt-1">Poprzednie {zl(st.stale)} poszło na zeszły termin – zbieracie od nowa.</div>}
                  </div>
                  {st.leftThisMonth > 0.5 && (
                    <button
                      onClick={() => contribute(o.id, Math.round(st.leftThisMonth))}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium text-white transition hover:opacity-90"
                      style={{ background: k.color }}
                    >
                      <PiggyBank size={16} /> Odłożone {zl(st.leftThisMonth)} w tym miesiącu
                    </button>
                  )}
                  {st.leftThisMonth <= 0.5 && !done && st.savedThisMonth > 0 && (
                    <div className="mt-3 rounded-xl bg-moss/10 py-2 text-center text-xs font-medium text-moss">Ten miesiąc odłożony ✓</div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {edit && (
        <EditModal
          title={edit.id ? "Edytuj okazję" : "Nowa okazja"}
          fields={fields}
          initial={{ ...edit, month: String(edit.month ?? 1), movable: !!edit.movable, year: edit.year ?? today.getFullYear() }}
          extra={
            edit.id
              ? undefined
              : (v, set) => (
                  <div className="col-span-2 flex flex-wrap gap-1.5">
                    {PRESETS.map((p) => (
                      <button
                        type="button"
                        key={p.name}
                        onClick={() => {
                          set("name", p.name);
                          set("emoji", p.emoji);
                          set("kind", p.kind);
                          set("yearly", true);
                          set("movable", !!p.movable);
                          if (p.month) set("month", String(p.month));
                          if (p.day) set("day", String(p.day));
                        }}
                        className={`rounded-full border px-2.5 py-1 text-xs transition hover:bg-line ${v.name === p.name ? "border-ink bg-line" : "border-line"}`}
                      >
                        {p.emoji} {p.name}
                      </button>
                    ))}
                  </div>
                )
          }
          onClose={() => setEdit(null)}
          onDelete={edit.id ? () => update((d) => void (d.occasions = d.occasions.filter((o) => o.id !== edit.id))) : undefined}
          onSave={(v) =>
            update((d) => {
              const o: Occasion = {
                id: (edit.id as string) ?? uid(),
                name: String(v.name || "Okazja"),
                emoji: String(v.emoji || "🎁"),
                kind: v.kind as OccasionKind,
                yearly: !!v.yearly,
                movable: v.yearly && v.movable ? "easter" : undefined,
                month: Number(v.month ?? 1),
                day: Math.min(31, Math.max(1, Number(v.day ?? 1))),
                year: v.yearly ? undefined : Number(v.year ?? today.getFullYear()),
                budget: Number(v.budget ?? 0),
                saved: Number(v.saved ?? 0),
              };
              const next = nextOccurrence(o, today);
              if (next) o.savedFor = iso(next);
              const prev = d.occasions.find((x) => x.id === o.id);
              const mk = monthKey(today.getFullYear(), today.getMonth());
              // zachowujemy informację o tegomiesięcznej wpłacie, jeśli kwota się nie zmieniła
              if (prev?.savedMonth?.key === mk && prev.saved === o.saved) o.savedMonth = prev.savedMonth;
              const i = d.occasions.findIndex((x) => x.id === o.id);
              if (i >= 0) d.occasions[i] = o;
              else d.occasions.push(o);
            })
          }
        />
      )}
    </div>
  );
}
