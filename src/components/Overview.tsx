"use client";

import { ArrowRight, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { MONTHS, fmtDate, goalStatus, isPaid, monthEntries, summary, todayDate, uid, zl } from "@/lib/calc";
import { useStore } from "@/lib/store";
import { buildTips } from "@/lib/tips";
import type { Income } from "@/lib/types";
import { ChecklistRow } from "./Checklist";
import { TipCard } from "./Tips";
import { Bar, Card, EditModal, SectionTitle, Stat } from "./ui";

export function Overview({ go }: { go: (tab: string) => void }) {
  const { state, update, view, viewKey } = useStore();
  const today = todayDate();
  const sm = useMemo(() => summary(state, today), [state]); // eslint-disable-line react-hooks/exhaustive-deps
  const [editInc, setEditInc] = useState<Partial<Income> | null>(null);

  const entries = monthEntries(state, view.y, view.m);
  const total = entries.reduce((a, e) => a + e.amount, 0);
  const paid = entries.filter((e) => isPaid(state, viewKey, e.key)).reduce((a, e) => a + e.amount, 0);
  const unpaid = entries.filter((e) => !isPaid(state, viewKey, e.key));

  const ownTotal = Object.values(sm.ownCosts).reduce((a, b) => a + b, 0);
  const segments = [
    { label: "Koszty wspólne", value: sm.sharedCosts, color: "#1f6f4a" },
    { label: "Własne wydatki", value: ownTotal, color: "#2563eb" },
    { label: "Okazje (ten mies.)", value: sm.occasionsMonth, color: "#c2410c" },
    { label: "Cele", value: sm.goalsMonthly, color: "#e0a82e" },
  ];
  const base = Math.max(sm.incomeTotal, sm.outflow, 1);
  const tips = buildTips(state, today).filter((t) => t.level !== "ok").slice(0, 3);
  const upcomingOcc = sm.occStatuses
    .filter((x) => x.st.date)
    .sort((a, b) => a.st.days - b.st.days)
    .slice(0, 4);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Dochody */}
      <Card className="lg:col-span-5">
        <SectionTitle
          right={
            <button
              onClick={() => setEditInc({ personId: state.persons[0]?.id, name: "Pensja" })}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-moss hover:bg-moss/10"
            >
              <Plus size={15} /> Dochód
            </button>
          }
        >
          Dochody
        </SectionTitle>
        <div className="mb-4 font-display text-4xl font-bold tabular-nums tracking-tight">
          {zl(sm.incomeTotal)}
          <span className="ml-1 text-base font-normal text-muted">/ mies. razem</span>
        </div>
        <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-line">
          {state.persons.map((p) => (
            <div key={p.id} style={{ width: `${sm.incomeTotal ? ((sm.incomeBy[p.id] ?? 0) / sm.incomeTotal) * 100 : 0}%`, background: p.color }} className="transition-all duration-700" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {state.persons.map((p) => (
            <div key={p.id} className="rounded-xl bg-paper p-3">
              <div className="mb-1 flex items-center gap-1.5 text-sm font-semibold" style={{ color: p.color }}>
                <span className="size-2 rounded-full" style={{ background: p.color }} />
                {p.name}
              </div>
              <div className="font-display text-xl font-semibold tabular-nums">{zl(sm.incomeBy[p.id] ?? 0)}</div>
              <ul className="mt-1.5 space-y-0.5">
                {state.incomes
                  .filter((i) => i.personId === p.id)
                  .map((i) => (
                    <li key={i.id}>
                      <button onClick={() => setEditInc(i)} className="flex w-full justify-between rounded px-1 text-xs text-muted hover:bg-line/60 hover:text-ink">
                        <span>{i.name}</span>
                        <span className="tabular-nums">{zl(i.amount)}</span>
                      </button>
                    </li>
                  ))}
                <li>
                  <button onClick={() => setEditInc({ personId: p.id, name: "" })} className="px-1 text-xs text-moss hover:underline">
                    + dodaj
                  </button>
                </li>
              </ul>
            </div>
          ))}
        </div>
      </Card>

      {/* Rozdysponowanie */}
      <Card className="lg:col-span-7">
        <SectionTitle>Gdzie idą pieniądze</SectionTitle>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Koszty / mies." value={zl(sm.costs)} sub={`w tym własne ${zl(ownTotal)}`} />
          <Stat label="Okazje teraz" value={zl(sm.occasionsMonth)} sub="do odłożenia w tym mies." />
          <Stat label="Na cele" value={zl(sm.goalsMonthly)} sub="planowane wpłaty" />
          <Stat
            label={sm.free >= 0 ? "Zostaje" : "Brakuje"}
            value={zl(Math.abs(sm.free))}
            accent={sm.free >= 0 ? "var(--color-moss)" : "var(--color-clay)"}
            sub={sm.incomeTotal ? `${Math.round((sm.free / sm.incomeTotal) * 100)}% dochodu` : undefined}
          />
        </div>
        <div className="mt-5 flex h-7 overflow-hidden rounded-lg bg-line">
          {segments.map((s) => (
            <div
              key={s.label}
              title={`${s.label}: ${zl(s.value)}`}
              className="h-full transition-all duration-700"
              style={{ width: `${(s.value / base) * 100}%`, background: s.color }}
            />
          ))}
          {sm.free > 0 && <div className="h-full" style={{ width: `${(sm.free / base) * 100}%`, background: "repeating-linear-gradient(45deg,#1f6f4a22 0 6px,transparent 6px 12px)" }} />}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {segments.map((s) => (
            <span key={s.label} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
              {s.label} <b className="tabular-nums text-ink">{zl(s.value)}</b>
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border border-moss/40" /> wolne
          </span>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {sm.split.map((x) => (
            <div key={x.person.id} className="rounded-xl border border-line p-3 text-sm">
              <div className="font-semibold" style={{ color: x.person.color }}>
                {x.person.name}
              </div>
              <div className="mt-1 flex justify-between text-muted">
                <span>dokłada do wspólnego ({Math.round(x.ratio * 100)}%)</span>
                <span className="tabular-nums text-ink">{zl(x.share)}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>własne wydatki</span>
                <span className="tabular-nums text-ink">{zl(x.own)}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-line pt-1 font-medium">
                <span>zostaje na swoje</span>
                <span className={`tabular-nums ${x.left < 0 ? "text-clay" : "text-moss"}`}>{zl(x.left)}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Checklista miesiąca */}
      <Card className="lg:col-span-7">
        <SectionTitle
          right={
            <button onClick={() => go("kalendarz")} className="inline-flex items-center gap-1 text-sm text-moss hover:underline">
              Kalendarz <ArrowRight size={14} />
            </button>
          }
        >
          Płatności – {MONTHS[view.m]}
        </SectionTitle>
        <div className="mb-1 flex justify-between text-sm">
          <span className="text-muted">
            Opłacone {entries.length - unpaid.length} z {entries.length}
          </span>
          <span className="font-semibold tabular-nums">
            {zl(paid)} / {zl(total)}
          </span>
        </div>
        <Bar value={paid} max={total} height={12} />
        <div className="mt-3 max-h-80 overflow-y-auto">
          {unpaid.length === 0 && entries.length > 0 && <p className="py-6 text-center text-sm text-moss">Wszystko opłacone w tym miesiącu 🎉</p>}
          {unpaid.slice(0, 8).map((e) => (
            <ChecklistRow key={e.key} e={e} />
          ))}
          {unpaid.length > 8 && (
            <button onClick={() => go("kalendarz")} className="mt-1 w-full text-center text-xs text-muted hover:text-ink">
              + {unpaid.length - 8} więcej w kalendarzu
            </button>
          )}
        </div>
      </Card>

      {/* Okazje */}
      <Card className="lg:col-span-5">
        <SectionTitle
          right={
            <button onClick={() => go("okazje")} className="inline-flex items-center gap-1 text-sm text-moss hover:underline">
              Wszystkie <ArrowRight size={14} />
            </button>
          }
        >
          Najbliższe okazje
        </SectionTitle>
        <ul className="space-y-3">
          {upcomingOcc.map(({ o, st }) => (
            <li key={o.id}>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate">
                  {o.emoji} <b>{o.name}</b> <span className="text-muted">· {fmtDate(st.date!)} · za {st.days} dni</span>
                </span>
                <span className="shrink-0 tabular-nums text-muted">
                  {zl(st.saved)} / {zl(o.budget)}
                </span>
              </div>
              <Bar value={st.saved} max={o.budget} color="var(--color-clay)" height={8} />
              {st.leftThisMonth > 0 && <div className="mt-0.5 text-[11px] text-clay">w tym miesiącu odłóżcie {zl(st.leftThisMonth)}</div>}
            </li>
          ))}
          {upcomingOcc.length === 0 && <p className="text-sm text-muted">Brak okazji – dodajcie urodziny i święta.</p>}
        </ul>
      </Card>

      {/* Cele */}
      <Card className="lg:col-span-5">
        <SectionTitle
          right={
            <button onClick={() => go("cele")} className="inline-flex items-center gap-1 text-sm text-moss hover:underline">
              Cele <ArrowRight size={14} />
            </button>
          }
        >
          Cele
        </SectionTitle>
        <ul className="space-y-3">
          {state.goals.map((g) => {
            const st = goalStatus(g, state.investments, today);
            return (
              <li key={g.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>
                    {g.emoji} <b>{g.name}</b>
                  </span>
                  <span className="tabular-nums text-muted">{Math.round(st.pct * 100)}%</span>
                </div>
                <Bar value={st.have} max={g.target} color={g.color} height={8} />
              </li>
            );
          })}
        </ul>
      </Card>

      {/* Porady */}
      <Card className="lg:col-span-7">
        <SectionTitle
          right={
            <button onClick={() => go("porady")} className="inline-flex items-center gap-1 text-sm text-moss hover:underline">
              Wszystkie porady <ArrowRight size={14} />
            </button>
          }
        >
          Co warto zmienić
        </SectionTitle>
        <div className="space-y-2">
          {tips.map((t) => (
            <TipCard key={t.id} t={t} />
          ))}
          {tips.length === 0 && <p className="text-sm text-moss">Budżet wygląda zdrowo 👌</p>}
        </div>
      </Card>

      {editInc && (
        <EditModal
          title={editInc.id ? "Edytuj dochód" : "Nowy dochód"}
          fields={[
            { key: "personId", label: "Czyj", type: "select", half: true, options: state.persons.map((p) => ({ value: p.id, label: p.name })) },
            { key: "name", label: "Źródło", type: "text", half: true, placeholder: "Pensja, premia, zlecenia…" },
            { key: "amount", label: "Kwota netto / miesiąc (zł)", type: "number" },
          ]}
          initial={editInc}
          onClose={() => setEditInc(null)}
          onDelete={editInc.id ? () => update((d) => void (d.incomes = d.incomes.filter((i) => i.id !== editInc.id))) : undefined}
          onSave={(v) =>
            update((d) => {
              const inc: Income = { id: (editInc.id as string) ?? uid(), personId: String(v.personId), name: String(v.name || "Dochód"), amount: Number(v.amount ?? 0) };
              const i = d.incomes.findIndex((x) => x.id === inc.id);
              if (i >= 0) d.incomes[i] = inc;
              else d.incomes.push(inc);
            })
          }
        />
      )}
    </div>
  );
}
