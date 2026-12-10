"use client";

import { CalendarDays, Gift, Plus, Target, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { goalStatus, monthEntries, num, occasionStatus, payerOf, personCount, todayDate, uid, viewedSummary } from "@/lib/calc";
import { useStore } from "@/lib/store";
import { buildChallenges } from "@/lib/tips";
import type { Income, OccasionKind } from "@/lib/types";
import { MiniMonth } from "./CalendarView";
import { ChecklistRow } from "./Checklist";
import { Bar, Card, DoneMark, EditModal, SectionTitle, StepBar } from "./ui";

export function Overview({ go }: { go: (tab: string) => void }) {
  const { state, update, view, viewKey, profile } = useStore();
  const today = todayDate();
  const sm = useMemo(() => viewedSummary(state, today, profile, viewKey), [state, profile, viewKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const [editInc, setEditInc] = useState<Partial<Income> | null>(null);
  const me = state.persons.find((p) => p.id === profile);

  const entries = monthEntries(state, view.y, view.m).filter((e) => {
    if (profile !== "shared" && !(e.kind === "occasion" || e.ownerId === "shared" || e.ownerId === profile)) return false;
    if (e.kind === "cost" && state.costs.find((c) => c.id === e.refId)?.pooled) return false;
    return true;
  });
  const unpaid = entries.filter((e) => !payerOf(state, viewKey, e.key));
  const segments = [
    { icon: Wallet, label: "Wydatki", value: sm.costs },
    { icon: Gift, label: "Okazje", value: sm.occasionsMonth },
    { icon: Target, label: "Cele", value: sm.goalsMonthly },
  ];
  const base = Math.max(sm.outflow, 1);
  const scale = profile === "shared" ? 1 : 1 / personCount(state);
  const columnOf = (kind: OccasionKind) => (kind === "swieta" || kind === "urodziny" ? kind : "okazje");
  const occasionGroups = (
    [
      { id: "swieta", title: "Święta", emoji: "🎄" },
      { id: "urodziny", title: "Urodziny", emoji: "🎂" },
      { id: "okazje", title: "Okazje", emoji: "🎁" },
    ] as const
  ).map((g) => {
    const items = state.occasions.filter((o) => columnOf(o.kind) === g.id);
    const month = items.reduce((a, o) => a + occasionStatus(o, today).monthTarget, 0) * scale;
    const total = items.reduce((a, o) => a + o.budget, 0) * scale;
    return { ...g, month, total };
  });
  const challenges = buildChallenges(state, today, profile);
  const challenge = challenges.find((c) => (c.id === "extras-cap" ? c.progress <= 0 : c.progress < c.goal)) ?? challenges[0];
  const mine = state.incomes.filter((i) => i.personId === profile);

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card className="lg:col-span-5">
        <SectionTitle
          right={
            <button onClick={() => setEditInc({ personId: me?.id ?? state.persons[0]?.id, name: "Pensja" })} className="inline-flex items-center gap-1 text-sm text-moss">
              <Plus size={15} /> Dochód
            </button>
          }
        >
          Dochody
        </SectionTitle>
        <div className="font-display text-4xl font-bold tabular-nums">{num(sm.incomeTotal)}</div>
        {profile === "shared" ? (
          <div className="mt-3 flex h-10 overflow-hidden rounded-full bg-line">
            {state.persons.map((p) => {
              const value = sm.incomeBy[p.id] ?? 0;
              const width = sm.incomeTotal > 0 ? (value / sm.incomeTotal) * 100 : 100 / Math.max(1, state.persons.length);
              return (
                <div key={p.id} title={p.name} className="flex h-full items-center justify-center gap-1 overflow-hidden px-2 text-xs font-semibold text-white" style={{ width: `${width}%`, background: p.color, minWidth: value > 0 ? 72 : 0 }}>
                  <span>{p.emoji}</span>
                  <span className="tabular-nums">{num(value)}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <ul className="mt-3 space-y-1">
            {mine.map((i) => (
              <li key={i.id}>
                <button onClick={() => setEditInc(i)} className="flex w-full items-baseline justify-between gap-3 text-left hover:text-moss">
                  <span className="text-lg">{i.name}</span>
                  <span className="font-display text-2xl font-semibold tabular-nums">{num(i.amount)}</span>
                </button>
              </li>
            ))}
            {mine.length === 0 && <li className="text-sm text-muted">Dodaj pensję albo inne źródło.</li>}
          </ul>
        )}
      </Card>

      <Card className="lg:col-span-7">
        <SectionTitle>Gdzie idą pieniądze</SectionTitle>
        <div className="font-display text-4xl font-bold tabular-nums">{num(sm.outflow)}</div>
        <div className="mt-3 flex h-12 overflow-hidden rounded-full bg-line">
          {segments.map((s, i) => (
            <div
              key={s.label}
              title={s.label}
              className="flex h-full items-center justify-center gap-1 overflow-hidden px-2 text-xs font-semibold text-white"
              style={{ width: `${(s.value / base) * 100}%`, background: "var(--color-moss)", opacity: 1 - i * 0.22, minWidth: s.value > 0 ? 88 : 0 }}
            >
              <s.icon size={15} />
              <span className="tabular-nums">{num(s.value)}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="text-sm text-muted">zostaje</span>
          <span className={`font-display text-3xl font-bold tabular-nums ${sm.free < 0 ? "text-clay" : "text-moss"}`}>{num(sm.free)}</span>
        </div>
      </Card>

      <Card className="lg:col-span-4">
        <SectionTitle
          right={
            <button onClick={() => go("kalendarz")} className="text-muted hover:text-ink" aria-label="Kalendarz">
              <CalendarDays size={16} />
            </button>
          }
        >
          Miesiąc
        </SectionTitle>
        <MiniMonth onOpen={() => go("kalendarz")} />
      </Card>

      <Card className="lg:col-span-4">
        <SectionTitle
          right={
            <button onClick={() => go("kalendarz")} className="text-xs text-moss">
              {unpaid.length} otwarte
            </button>
          }
        >
          Do zapłaty
        </SectionTitle>
        {unpaid.slice(0, 4).map((e) => (
          <ChecklistRow key={e.key} e={e} compact />
        ))}
        {unpaid.length === 0 && <p className="text-sm text-moss">Wszystko odhaczone.</p>}
      </Card>

      <Card className="lg:col-span-4">
        <SectionTitle
          right={
            <button onClick={() => go("okazje")} className="text-muted" aria-label="Okazje">
              <Gift size={16} />
            </button>
          }
        >
          Okazje
        </SectionTitle>
        <ul className="space-y-3">
          {occasionGroups.map((g) => (
            <li key={g.id}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">
                  {g.emoji} {g.title}
                </span>
                <span className="tabular-nums">
                  <b>{num(g.month)}</b>
                  <span className="text-xs text-muted"> / {num(g.total)}</span>
                </span>
              </div>
              <div className="mt-1">
                <Bar value={g.month} max={Math.max(g.total, 1)} height={6} />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="lg:col-span-7">
        <SectionTitle
          right={
            <button onClick={() => go("cele")} className="text-muted" aria-label="Cele">
              <Target size={16} />
            </button>
          }
        >
          Cele
        </SectionTitle>
        <div className="mb-1 text-right text-[11px] font-medium uppercase tracking-wider text-muted">wpłata w tym miesiącu</div>
        <ul className="space-y-2">
          {[...state.goals]
            .sort((a, b) => a.priority - b.priority)
            .map((g) => {
              const st = goalStatus(g, state.investments, today);
              return (
                <li key={g.id} className="flex items-center gap-3">
                  <span className="w-6 text-center">{g.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-sm">
                      <span className="truncate font-medium">{g.name}</span>
                      <span className="tabular-nums text-muted">{Math.round(st.pct * 100)}%</span>
                    </div>
                    <Bar value={st.have} max={g.target} height={6} />
                  </div>
                  <span className="w-16 shrink-0 text-right text-sm font-semibold tabular-nums">{num(g.monthly * scale)}</span>
                </li>
              );
            })}
        </ul>
      </Card>

      <Card className="lg:col-span-5">
        <SectionTitle>Challenge</SectionTitle>
        {challenge ? (
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="font-medium">{challenge.title}</div>
              <p className="mt-1 text-sm text-muted">{challenge.detail}</p>
              <div className="mt-2">
                <StepBar value={challenge.progress} max={challenge.goal} steps={challenge.goal <= 12 ? challenge.goal : 6} />
              </div>
              <div className="mt-1 text-xs tabular-nums text-muted">
                {num(challenge.progress)} / {num(challenge.goal)}
              </div>
            </div>
            <DoneMark done={challenge.id === "extras-cap" ? challenge.progress > 0 : challenge.progress >= challenge.goal} />
          </div>
        ) : (
          <p className="text-sm text-muted">Na ten miesiąc spokój.</p>
        )}
      </Card>

      {editInc && (
        <EditModal
          title={editInc.id ? "Edytuj dochód" : "Nowy dochód"}
          fields={[
            { key: "personId", label: "Czyj", type: "select", half: true, options: state.persons.map((p) => ({ value: p.id, label: `${p.emoji} ${p.name}` })) },
            { key: "name", label: "Źródło", type: "text", half: true, placeholder: "Pensja, premia…" },
            { key: "amount", label: "Kwota / miesiąc (zł)", type: "number" },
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
