"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { MONTHS, fmtDate, iso, monthKey, nextOccurrence, num, occasionSchedule, occasionStatus, personCount, potShare, todayDate, uid } from "@/lib/calc";
import { useStore } from "@/lib/store";
import type { Occasion, OccasionKind, Payer } from "@/lib/types";
import { Bar, Card, EditModal, PayerPicker, type FieldDef } from "./ui";

const COLUMNS: { id: "swieta" | "urodziny" | "okazje"; title: string; kind: OccasionKind; emoji: string }[] = [
  { id: "swieta", title: "Święta", kind: "swieta", emoji: "🎄" },
  { id: "urodziny", title: "Urodziny", kind: "urodziny", emoji: "🎂" },
  { id: "okazje", title: "Okazje", kind: "wydarzenie", emoji: "🎁" },
];

const fields: FieldDef[] = [
  { key: "emoji", label: "Ikonka", type: "text", half: true },
  { key: "name", label: "Nazwa", type: "text", half: true, placeholder: "np. Urodziny Kasi" },
  {
    key: "kind",
    label: "Rodzaj",
    type: "select",
    half: true,
    options: [
      { value: "swieta", label: "Święta" },
      { value: "urodziny", label: "Urodziny" },
      { value: "rocznica", label: "Rocznica" },
      { value: "wydarzenie", label: "Inna okazja" },
    ],
  },
  { key: "yearly", label: "Powtarza się co roku", type: "checkbox", half: true },
  { key: "movable", label: "Data ruchoma (Wielkanoc)", type: "checkbox", showIf: (v) => !!v.yearly },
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
  { key: "budget", label: "Ile trzeba mieć (zł)", type: "number", half: true },
  { key: "saved", label: "Już odłożone (zł)", type: "number", half: true },
];

export function Occasions() {
  const { state, update, view, profile } = useStore();
  const today = todayDate();
  const [edit, setEdit] = useState<Partial<Occasion> | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [who, setWho] = useState<Record<string, Payer>>({});
  const n = personCount(state);
  const scale = profile === "shared" ? 1 : 1 / n;

  const rows = state.occasions
    .map((o) => ({ o, st: occasionStatus(o, today) }))
    .sort((a, b) => (a.st.date ? a.st.days : 1e9) - (b.st.date ? b.st.days : 1e9));
  const schedule = occasionSchedule(state.occasions, today, 12);
  const viewKey = `${view.y}-${String(view.m + 1).padStart(2, "0")}`;

  const shownBudget = (o: Occasion) => (profile === "shared" ? o.budget : o.budget / n);
  const shownSaved = (o: Occasion, saved: number) => potShare(saved, state.occasionPaid?.[o.id], profile, state);
  const shownMonth = (o: Occasion, saved: number, months: number) => (months > 0 ? Math.max(0, shownBudget(o) - shownSaved(o, saved)) / months : 0);

  const contribute = (id: string, amount: number, payer: Payer) =>
    update((d) => {
      const o = d.occasions.find((x) => x.id === id);
      if (!o || !amount) return;
      const st = occasionStatus(o, today);
      if (!st.date) return;
      if (!d.occasionPaid[o.id]) d.occasionPaid[o.id] = {};
      const known = Object.values(d.occasionPaid[o.id]).some((v) => v > 0);
      if (!known && st.saved > 0) {
        const each = st.saved / d.persons.length;
        for (const p of d.persons) d.occasionPaid[o.id][p.id] = each;
      }
      o.saved = Math.round((st.saved + amount) * 100) / 100;
      o.savedFor = iso(st.date);
      o.savedMonth = { key: monthKey(today.getFullYear(), today.getMonth()), amount: st.savedThisMonth + amount };
      if (payer === "shared") {
        const each = amount / d.persons.length;
        for (const p of d.persons) d.occasionPaid[o.id][p.id] = (d.occasionPaid[o.id][p.id] ?? 0) + each;
      } else {
        d.occasionPaid[o.id][payer] = (d.occasionPaid[o.id][payer] ?? 0) + amount;
      }
    });

  const setGifts = (id: string, giftCount: number, perGift: number) =>
    update((d) => {
      const o = d.occasions.find((x) => x.id === id);
      if (!o) return;
      o.giftCount = Math.max(0, Math.round(giftCount));
      o.perGift = Math.max(0, perGift);
      if (o.giftCount > 0 && o.perGift > 0) o.budget = Math.round(o.giftCount * o.perGift * 100) / 100;
    });

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-12">
          {schedule.map((m) => (
            <div key={m.key} className={`rounded-2xl px-1 py-1.5 ${m.key === viewKey ? "bg-line/70" : ""}`}>
              <div className="text-center text-sm font-semibold">{m.label}</div>
              <div className="text-center text-[11px] tabular-nums text-muted">{m.total > 0 ? num(m.total * scale) : "·"}</div>
              <div className="mt-1 flex min-h-2 flex-wrap justify-center gap-0.5">
                {m.parts.map((p) => (
                  <span key={p.id} title={state.occasions.find((o) => o.id === p.id)?.name} className="size-1 rounded-full bg-moss" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const items = rows.filter(({ o }) => (o.kind === "swieta" || o.kind === "urodziny" ? o.kind : "okazje") === col.id);
          return (
            <section key={col.id} className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">
                  {col.emoji} {col.title}
                </h2>
                <button
                  onClick={() => setEdit({ emoji: col.emoji, kind: col.kind, yearly: true, month: today.getMonth() + 1, day: 1, budget: 200, saved: 0 })}
                  className="text-sm text-moss hover:underline"
                >
                  + dodaj
                </button>
              </div>
              {items.length > 0 && (
                <div className="rounded-2xl border border-line bg-card p-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-muted">w tym miesiącu</span>
                    <b className="font-display text-2xl tabular-nums">{num(items.reduce((a, { o, st }) => a + shownMonth(o, st.saved, st.months), 0))}</b>
                  </div>
                  <div className="flex items-baseline justify-between text-sm text-muted">
                    <span>trzeba mieć</span>
                    <span className="tabular-nums">{num(items.reduce((a, { o }) => a + shownBudget(o), 0))}</span>
                  </div>
                  <div className="mt-2">
                    <Bar
                      value={items.reduce((a, { o, st }) => a + shownSaved(o, st.saved), 0)}
                      max={Math.max(1, items.reduce((a, { o }) => a + shownBudget(o), 0))}
                      height={8}
                    />
                  </div>
                </div>
              )}
              {items.map(({ o, st }) => {
                const saved = shownSaved(o, st.saved);
                const monthTarget = shownMonth(o, st.saved, st.months);
                const payer = who[o.id] ?? "shared";
                return (
                  <article key={o.id} className="rounded-2xl border border-line bg-card p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-medium">
                          {o.emoji} {o.name}
                        </div>
                        <div className="text-xs text-muted">{st.date ? fmtDate(st.date) : "minęło"}</div>
                      </div>
                      <button onClick={() => setEdit({ ...o, saved: st.saved })} className="rounded-lg p-1 text-muted hover:bg-line" aria-label="Edytuj">
                        <Pencil size={13} />
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-end gap-2 text-sm">
                      <label className="flex flex-col text-[11px] text-muted">
                        prezentów
                        <input
                          inputMode="numeric"
                          defaultValue={o.giftCount ?? 1}
                          key={`${o.id}-n-${o.giftCount ?? 1}`}
                          onBlur={(e) => setGifts(o.id, Number(e.target.value) || 0, o.perGift ?? o.budget)}
                          className="w-16 rounded-lg border border-line bg-paper px-2 py-1 text-sm text-ink outline-none"
                        />
                      </label>
                      <label className="flex flex-col text-[11px] text-muted">
                        na jeden
                        <input
                          inputMode="decimal"
                          defaultValue={o.perGift ?? o.budget}
                          key={`${o.id}-u-${o.perGift ?? o.budget}`}
                          onBlur={(e) => setGifts(o.id, o.giftCount ?? 1, Number(e.target.value.replace(",", ".")) || 0)}
                          className="w-20 rounded-lg border border-line bg-paper px-2 py-1 text-sm text-ink outline-none"
                        />
                      </label>
                      <div className="ml-auto text-right text-xs text-muted">
                        <div>rata {num(monthTarget)}</div>
                        <div>wpłacone {num(saved)}</div>
                      </div>
                    </div>
                    {st.date && (
                      <form
                        className="mt-2 flex flex-wrap items-center gap-1"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const raw = Number(String(draft[o.id] ?? "").replace(",", "."));
                          if (raw > 0) contribute(o.id, raw, payer);
                          setDraft((p) => ({ ...p, [o.id]: "" }));
                        }}
                      >
                        <PayerPicker persons={state.persons} value={payer} onChange={(p) => p && setWho((prev) => ({ ...prev, [o.id]: p as Payer }))} />
                        <input
                          inputMode="decimal"
                          value={draft[o.id] ?? ""}
                          onChange={(e) => setDraft((p) => ({ ...p, [o.id]: e.target.value }))}
                          placeholder="wpłacono"
                          className="w-24 rounded-xl border border-line bg-paper px-2 py-1.5 text-sm outline-none"
                        />
                        <button className="shrink-0 rounded-xl bg-ink px-2.5 py-1.5 text-sm text-paper">Zapisz</button>
                      </form>
                    )}
                  </article>
                );
              })}
              {items.length === 0 && <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-muted">Pusto.</p>}
            </section>
          );
        })}
      </div>

      {edit && (
        <EditModal
          title={edit.id ? "Edytuj okazję" : "Nowa okazja"}
          fields={fields}
          initial={{ ...edit, month: String(edit.month ?? 1), movable: !!edit.movable, year: edit.year ?? today.getFullYear() }}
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
