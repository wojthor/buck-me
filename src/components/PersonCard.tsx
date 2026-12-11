"use client";

import { useMemo } from "react";
import {
  MONTHS,
  goalStatus,
  isDue,
  monthlyEq,
  num,
  occasionStatus,
  payerOf,
  personCount,
  todayDate,
  viewedSummary,
} from "@/lib/calc";
import { useStore } from "@/lib/store";
import type { Person } from "@/lib/types";
import { Bar, Card, DoneMark, SectionTitle } from "./ui";

/**
 * Karta jednej osoby: tylko podgląd tego, co ta osoba ma we wspólnym budżecie.
 * Nic tu się nie edytuje – zmiany robi się na widoku wspólnym.
 */
export function PersonCard({ person }: { person: Person }) {
  const { state, view, viewKey } = useStore();
  const today = todayDate();
  const pid = person.id;
  const n = personCount(state);
  const sm = useMemo(() => viewedSummary(state, today, pid, viewKey), [state, pid, viewKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const others = state.persons.filter((p) => p.id !== pid);

  const incomes = state.incomes.filter((i) => i.personId === pid);
  const income = incomes.reduce((a, i) => a + i.amount, 0);

  // Rachunki wspólne w oglądanym miesiącu: ile wypada na tę osobę, ile faktycznie zapłaciła
  const sharedBills = state.costs
    .filter((c) => c.ownerId === "shared" && !c.pooled && isDue(c, view.y, view.m))
    .map((c) => {
      const payer = payerOf(state, viewKey, c.id);
      const split = state.splits?.[viewKey]?.[c.id];
      const fair = c.amount / n;
      let paidMe = 0;
      if (payer) {
        if (split && typeof split[pid] === "number") paidMe = split[pid];
        else if (payer === "shared") paidMe = fair;
        else if (payer === pid) paidMe = c.amount;
      }
      return { c, payer, fair, paidMe };
    })
    .sort((a, b) => (a.c.dueDay ?? 99) - (b.c.dueDay ?? 99));
  const fairTotal = sharedBills.reduce((a, b) => a + b.fair, 0);
  const paidSettled = sharedBills.filter((b) => b.payer).reduce((a, b) => a + b.paidMe, 0);
  const fairSettled = sharedBills.filter((b) => b.payer).reduce((a, b) => a + b.fair, 0);
  const balance = paidSettled - fairSettled;

  const ownCosts = state.costs.filter((c) => c.ownerId === pid && !c.pooled);
  const ownMonthly = ownCosts.reduce((a, c) => a + monthlyEq(c), 0);

  // Uczciwa część wspólnego budżetu (po równo), niezależnie od tego, kto w tym miesiącu zapłacił
  const sharedMonthly = state.costs.filter((c) => c.ownerId === "shared" && !c.pooled).reduce((a, c) => a + monthlyEq(c), 0) / n;
  const myShare = sharedMonthly + sm.occasionsMonth + sm.goalsMonthly;
  const left = income - myShare - ownMonthly;

  const goals = state.goals
    .slice()
    .sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99))
    .map((g) => {
      const st = goalStatus(g, state.investments, today);
      const paidMap = state.goalPaid?.[g.id];
      const anyLogged = paidMap && Object.values(paidMap).some((v) => v > 0);
      const mine = anyLogged ? (paidMap?.[pid] ?? 0) : g.saved / n;
      return { g, st, mine, estimated: !anyLogged };
    });
  const goalsMine = goals.reduce((a, x) => a + x.mine, 0);

  const occasions = state.occasions
    .map((o) => {
      const st = occasionStatus(o, today);
      const paidMap = state.occasionPaid?.[o.id];
      const anyLogged = paidMap && Object.values(paidMap).some((v) => v > 0);
      const mine = anyLogged ? (paidMap?.[pid] ?? 0) : st.saved / n;
      return { o, st, mine, fair: o.budget / n, estimated: !anyLogged };
    })
    .filter((x) => x.st.date)
    .sort((a, b) => a.st.days - b.st.days);

  const invOwn = state.investments.filter((i) => i.ownerId === pid);
  const invShared = state.investments.filter((i) => i.ownerId === "shared");
  const invMine = invOwn.reduce((a, i) => a + i.amount, 0) + invShared.reduce((a, i) => a + i.amount, 0) / n;

  const otherName = others.length === 1 ? others[0].name : "reszty";

  return (
    <div className="flex flex-col gap-4">
      {/* Nagłówek karty */}
      <Card className="overflow-hidden p-0 sm:p-0">
        <div className="flex flex-wrap items-center gap-4 p-5" style={{ background: `${person.color}14` }}>
          <span className="grid size-16 place-items-center rounded-2xl bg-card text-4xl shadow-sm">{person.emoji}</span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium uppercase tracking-wider text-muted">karta osoby · {MONTHS[view.m]} {view.y}</div>
            <div className="font-display text-3xl font-extrabold tracking-tight" style={{ color: person.color }}>
              {person.name}
            </div>
            <div className="text-sm text-muted">
              {incomes.map((i) => `${i.name} ${num(i.amount)}`).join(" · ") || "brak wpisanych dochodów"}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
          <Tile label="Dochód" value={num(income)} />
          <Tile label="Część wspólnych" value={num(myShare)} sub={`rachunki ${num(sharedMonthly)}, okazje ${num(sm.occasionsMonth)}, cele ${num(sm.goalsMonthly)}`} />
          <Tile label="Własne" value={num(ownMonthly)} sub="średnio / mies." />
          <Tile label="Zostaje" value={num(left)} accent={left >= 0 ? person.color : "var(--color-clay)"} />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Rachunki wspólne */}
        <Card>
          <SectionTitle right={<span className="text-sm tabular-nums text-muted">część: {num(fairTotal)}</span>}>Wspólne rachunki</SectionTitle>
          <div
            className="mb-3 rounded-xl px-3 py-2 text-sm"
            style={{ background: Math.abs(balance) < 1 ? "var(--color-line)" : balance > 0 ? `${person.color}18` : "#c2410c14" }}
          >
            {fairSettled === 0 ? (
              <span className="text-muted">Nic jeszcze nie opłacone w tym miesiącu.</span>
            ) : Math.abs(balance) < 1 ? (
              <span>Rozliczone po równo ✓</span>
            ) : balance > 0 ? (
              <span>
                Dołożył(a) więcej o <b className="tabular-nums">{num(balance)}</b> – {otherName} oddaje.
              </span>
            ) : (
              <span>
                Do wyrównania dla: {otherName} – <b className="tabular-nums">{num(-balance)}</b>
              </span>
            )}
          </div>
          <ul className="divide-y divide-line">
            {sharedBills.map(({ c, payer, fair, paidMe }) => {
              const who = payer && payer !== "shared" ? state.persons.find((p) => p.id === payer) : null;
              return (
                <li key={c.id} className="flex items-center gap-2 py-2 text-sm">
                  <DoneMark done={!!payer} />
                  <span>{c.emoji}</span>
                  <span className="min-w-0 flex-1 truncate">
                    {c.name}
                    <span className="ml-1 text-[11px] text-muted">
                      {payer ? (who ? `zapłacił(a) ${who.emoji}` : "razem") : c.dueDay ? `do ${c.dueDay}.` : "w ciągu mies."}
                    </span>
                  </span>
                  <span className="text-right tabular-nums">
                    <b>{num(payer ? paidMe : fair)}</b>
                    <span className="block text-[10px] text-muted">{payer ? `z ${num(c.amount)}` : `część z ${num(c.amount)}`}</span>
                  </span>
                </li>
              );
            })}
            {sharedBills.length === 0 && <li className="py-4 text-sm text-muted">Brak wspólnych rachunków w tym miesiącu.</li>}
          </ul>
        </Card>

        <div className="flex flex-col gap-4">
          {/* Własne */}
          <Card>
            <SectionTitle right={<span className="text-sm tabular-nums text-muted">{num(ownMonthly)} / mies.</span>}>Własne wydatki</SectionTitle>
            <ul className="divide-y divide-line">
              {ownCosts.map((c) => {
                const due = isDue(c, view.y, view.m);
                const paid = due && !!payerOf(state, viewKey, c.id);
                return (
                  <li key={c.id} className={`flex items-center gap-2 py-2 text-sm ${due ? "" : "opacity-60"}`}>
                    {due ? <DoneMark done={paid} /> : <span className="size-5" />}
                    <span>{c.emoji}</span>
                    <span className="min-w-0 flex-1 truncate">
                      {c.name}
                      {!due && <span className="ml-1 text-[11px] text-muted">nie w tym miesiącu</span>}
                    </span>
                    <b className="tabular-nums">{num(c.amount)}</b>
                  </li>
                );
              })}
              {ownCosts.length === 0 && <li className="py-4 text-sm text-muted">Brak własnych wydatków.</li>}
            </ul>
          </Card>

          {/* Inwestycje */}
          <Card>
            <SectionTitle right={<span className="text-sm tabular-nums text-muted">{num(invMine)}</span>}>Inwestycje</SectionTitle>
            <ul className="divide-y divide-line text-sm">
              {[...invOwn, ...invShared].map((i) => {
                const g = state.goals.find((x) => x.id === i.goalId);
                const share = i.ownerId === "shared" ? i.amount / n : i.amount;
                return (
                  <li key={i.id} className="flex items-center gap-2 py-2">
                    <span className="min-w-0 flex-1 truncate">
                      {i.name}
                      <span className="ml-1 text-[11px] text-muted">
                        {i.ownerId === "shared" ? "wspólne, połowa" : "własne"}
                        {g && ` · ${g.emoji} ${g.name}`}
                      </span>
                    </span>
                    <b className="tabular-nums">{num(share)}</b>
                  </li>
                );
              })}
              {invOwn.length + invShared.length === 0 && <li className="py-4 text-muted">Brak inwestycji.</li>}
            </ul>
          </Card>
        </div>

        {/* Cele */}
        <Card>
          <SectionTitle right={<span className="text-sm tabular-nums text-muted">wpłacone: {num(goalsMine)}</span>}>Wkład w cele</SectionTitle>
          <ul className="space-y-3">
            {goals.map(({ g, st, mine, estimated }) => (
              <li key={g.id}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate">
                    {g.emoji} <b>{g.name}</b>
                  </span>
                  <span className="shrink-0 tabular-nums">
                    <b>{num(mine)}</b>
                    <span className="text-muted"> z {num(st.have)}</span>
                  </span>
                </div>
                <div className="flex h-2.5 overflow-hidden rounded-full bg-line">
                  <div className="h-full" style={{ width: `${Math.min(100, (mine / Math.max(1, g.target)) * 100)}%`, background: person.color }} />
                  <div className="h-full" style={{ width: `${Math.min(100, (Math.max(0, st.have - mine) / Math.max(1, g.target)) * 100)}%`, background: `${g.color}55` }} />
                </div>
                <div className="mt-0.5 text-[11px] text-muted">
                  cel {num(g.target)} · na głowę {num(g.monthly / n)} / mies.{estimated && " · szacunek (brak zapisanych wpłat)"}
                </div>
              </li>
            ))}
            {goals.length === 0 && <li className="text-sm text-muted">Brak celów.</li>}
          </ul>
        </Card>

        {/* Okazje */}
        <Card>
          <SectionTitle right={<span className="text-sm tabular-nums text-muted">w tym mies.: {num(sm.occasionsMonth)}</span>}>Wkład w okazje</SectionTitle>
          <ul className="space-y-3">
            {occasions.map(({ o, st, mine, fair, estimated }) => (
              <li key={o.id}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate">
                    {o.emoji} <b>{o.name}</b> <span className="text-muted">· za {st.days} dni</span>
                  </span>
                  <span className="shrink-0 tabular-nums">
                    <b>{num(mine)}</b>
                    <span className="text-muted"> / {num(fair)}</span>
                  </span>
                </div>
                <Bar value={mine} max={fair} color={person.color} height={8} />
                {estimated && st.saved > 0 && <div className="mt-0.5 text-[11px] text-muted">szacunek – wpłaty nie są przypisane do osób</div>}
              </li>
            ))}
            {occasions.length === 0 && <li className="text-sm text-muted">Brak okazji.</li>}
          </ul>
        </Card>
      </div>

      <p className="text-center text-xs text-muted">To tylko podgląd. Wpłaty, odhaczanie i edycja – na widoku wspólnym.</p>
    </div>
  );
}

function Tile({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: string }) {
  return (
    <div className="bg-card p-4">
      <div className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</div>
      <div className="font-display text-2xl font-semibold tabular-nums" style={{ color: accent }}>
        {value}
      </div>
      {sub && <div className="text-[11px] text-muted">{sub}</div>}
    </div>
  );
}
