"use client";

import { Pencil, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { MONTHS, cushionPlan, goalStatus, isEmergencyGoal, num, personCount, potShare, todayDate, uid, viewedSummary } from "@/lib/calc";
import { CAT_COLORS } from "@/lib/seed";
import { useStore } from "@/lib/store";
import type { Goal, Investment, Payer } from "@/lib/types";
import { Bar, Btn, Card, EditModal, PayerPicker, SectionTitle, type FieldDef } from "./ui";

const INV_KINDS = ["ETF", "Akcje", "Obligacje", "Lokata", "Konto oszczędnościowe", "IKE / IKZE", "PPK", "Krypto", "Złoto", "Inne"];

export function Goals() {
  const { state, update, profile } = useStore();
  const today = todayDate();
  const [editGoal, setEditGoal] = useState<Partial<Goal> | null>(null);
  const [editInv, setEditInv] = useState<Partial<Investment> | null>(null);
  const [pay, setPay] = useState<Record<string, string>>({});
  const [who, setWho] = useState<Record<string, Payer>>({});
  const sm = useMemo(() => viewedSummary(state, today, profile), [state, profile]); // eslint-disable-line react-hooks/exhaustive-deps
  const full = useMemo(() => viewedSummary(state, today, "shared"), [state]); // eslint-disable-line react-hooks/exhaustive-deps
  const plan = useMemo(() => cushionPlan(state, today), [state]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = personCount(state);
  const scale = profile === "shared" ? 1 : 1 / n;

  const ordered = [...state.goals].sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));
  const targetSum = ordered.reduce((a, g) => a + (isEmergencyGoal(g.name) ? Math.max(g.target, plan.adequate) : g.target), 0);
  const savedOf = (g: Goal) => {
    const cash = potShare(g.saved, state.goalPaid?.[g.id], profile, state);
    const invested = state.investments
      .filter((i) => i.goalId === g.id)
      .reduce((s, i) => {
        if (profile === "shared" || i.ownerId === profile) return s + i.amount;
        if (i.ownerId === "shared") return s + i.amount / n;
        return s;
      }, 0);
    return cash + invested;
  };
  const haveSum = ordered.reduce((a, g) => a + savedOf(g), 0);
  const canSave = Math.max(0, sm.incomeTotal - sm.costs - sm.occasionsMonth);

  const alloc = useMemo(() => {
    let pot = canSave;
    const out: Record<string, number> = {};
    for (const g of ordered) {
      const st = goalStatus(g, state.investments, today);
      const cushion = isEmergencyGoal(g.name);
      const need = (cushion ? plan.monthly : (st.required ?? g.monthly)) * scale;
      const give = Math.min(pot, Math.max(0, need));
      out[g.id] = give;
      pot -= give;
    }
    if (pot > 1 && ordered[0]) out[ordered[0].id] += pot;
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, profile, canSave]);

  const monthlyNeed = ordered.reduce((a, g) => {
    const st = goalStatus(g, state.investments, today);
    const cushion = isEmergencyGoal(g.name);
    return a + (cushion ? plan.monthly : (st.required ?? g.monthly)) * scale;
  }, 0);

  const goalFields: FieldDef[] = [
    { key: "emoji", label: "Ikonka", type: "text", half: true },
    { key: "name", label: "Nazwa celu", type: "text", half: true },
    { key: "target", label: "Kwota docelowa (zł)", type: "number", half: true },
    { key: "saved", label: "Już uzbierane (zł)", type: "number", half: true },
    { key: "monthly", label: "Planowana wpłata / mies. (zł)", type: "number", half: true },
    { key: "deadline", label: "Termin", type: "month", half: true },
    {
      key: "priority",
      label: "Priorytet",
      type: "select",
      options: [
        { value: "1", label: "1 – najważniejszy" },
        { value: "2", label: "2" },
        { value: "3", label: "3" },
        { value: "4", label: "4 – może poczekać" },
      ],
    },
    { key: "color", label: "Kolor", type: "color", options: CAT_COLORS.map((c) => ({ value: c, label: c })) },
  ];

  const invFields: FieldDef[] = [
    { key: "name", label: "Nazwa", type: "text", half: true },
    { key: "kind", label: "Rodzaj", type: "select", half: true, options: INV_KINDS.map((k) => ({ value: k, label: k })) },
    { key: "amount", label: "Wartość (zł)", type: "number", half: true },
    { key: "count", label: "Ile sztuk", type: "number", half: true, hint: "np. liczba obligacji" },
    { key: "period", label: "Na jaki okres", type: "text", half: true, placeholder: "4 lata, 6 mies." },
    { key: "rate", label: "Oprocentowanie (%)", type: "number", half: true },
    { key: "purpose", label: "Na co", type: "text", placeholder: "poduszka, wkład, wakacje…" },
    {
      key: "ownerId",
      label: "Kto kupił",
      type: "select",
      half: true,
      options: [{ value: "shared", label: "Wspólnie" }, ...state.persons.map((p) => ({ value: p.id, label: `${p.emoji} ${p.name}` }))],
    },
    {
      key: "goalId",
      label: "Do celu",
      type: "select",
      half: true,
      options: [{ value: "", label: "— bez celu —" }, ...state.goals.map((g) => ({ value: g.id, label: `${g.emoji} ${g.name}` }))],
    },
  ];

  const visibleInv = state.investments.filter((i) => profile === "shared" || i.ownerId === "shared" || i.ownerId === profile);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <Mini label="Łączny cel" value={num(targetSum * scale)} />
          <div className="mt-2">
            <Mini label="Uzbierane" value={num(haveSum)} />
          </div>
        </Card>
        <Card>
          <Mini label="Miesięcznie trzeba" value={num(monthlyNeed)} />
          <div className="mt-2">
            <Mini label="W tym miesiącu możemy" value={num(canSave)} accent />
          </div>
        </Card>
      </div>

      <Card>
        <SectionTitle>Kto ile dokłada</SectionTitle>
        <div className="flex h-12 overflow-hidden rounded-full bg-line">
          {state.persons.map((p) => {
            const ratio = full.incomeTotal > 0 ? (full.incomeBy[p.id] ?? 0) / full.incomeTotal : 1 / n;
            const amount = (full.goalsMonthly + full.occasionsMonth) * ratio;
            const sum = Math.max(1, full.goalsMonthly + full.occasionsMonth);
            return (
              <div key={p.id} className="flex h-full items-center justify-center gap-1 overflow-hidden px-2 text-xs font-semibold text-white" style={{ width: `${(amount / sum) * 100}%`, background: p.color, minWidth: 96 }}>
                <span>{p.emoji}</span>
                <span className="truncate">{p.name}</span>
                <span className="tabular-nums">{num(amount)}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <SectionTitle
        right={
          <Btn variant="primary" onClick={() => setEditGoal({ emoji: "🎯", target: 10000, saved: 0, monthly: 500, priority: state.goals.length + 1, color: CAT_COLORS[state.goals.length % CAT_COLORS.length] })}>
            <Plus size={16} /> Cel
          </Btn>
        }
      >
        Cele
      </SectionTitle>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {ordered.map((g) => {
          const st = goalStatus(g, state.investments, today);
          const cushion = isEmergencyGoal(g.name);
          const target = cushion ? Math.max(g.target, plan.adequate) : g.target;
          const have = savedOf(g);
          const targetView = target * scale;
          const monthly = (cushion ? plan.monthly : (st.required ?? g.monthly)) * scale;
          const deadline = g.deadline ? `${MONTHS[Number(g.deadline.slice(5)) - 1]} ${g.deadline.slice(0, 4)}` : "bez terminu";
          return (
            <article key={g.id} className="flex flex-col rounded-3xl border border-line bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display text-lg font-semibold">
                    {g.emoji} {g.name}
                  </div>
                  <div className="text-xs text-muted">priorytet {g.priority} · {deadline}</div>
                </div>
                <button onClick={() => setEditGoal({ ...g, priority: g.priority })} className="rounded-lg p-1 text-muted hover:bg-line" aria-label="Edytuj">
                  <Pencil size={14} />
                </button>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="font-display text-2xl font-bold tabular-nums">{num(have)}</span>
                <span className="text-sm tabular-nums text-muted">/ {num(targetView)}</span>
              </div>
              <div className="mt-1.5">
                <Bar value={have} max={targetView} />
              </div>
              <div className="mt-2 text-sm">
                w tym miesiącu możemy odłożyć <b className="tabular-nums">{num(alloc[g.id] ?? 0)}</b>
              </div>
              <div className="text-xs text-muted">żeby zdążyć: {num(monthly)} / mies.</div>
              {cushion && (
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  Poduszka ma pokryć 6 najdroższych zbliżających się miesięcy życia — teraz {num(plan.adequate * scale)}.
                  {plan.tightIn > 0
                    ? ` Za ${plan.tightIn} mies. koszty życia rosną, więc miesięczna wpłata jest liczona tak, żeby zdążyć, zanim poduszka zostanie w tyle.`
                    : " Bieżące pół roku jest na razie najdroższe, więc wpłata domyka właśnie tę kwotę."}
                </p>
              )}
              <form
                className="mt-3 flex flex-wrap items-center gap-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  const raw = Number(String(pay[g.id] ?? "").replace(",", "."));
                  const payer = who[g.id] ?? "shared";
                  if (raw > 0)
                    update((d) => {
                      const goal = d.goals.find((x) => x.id === g.id);
                      if (!goal) return;
                      if (!d.goalPaid[goal.id]) d.goalPaid[goal.id] = {};
                      const known = Object.values(d.goalPaid[goal.id]).some((v) => v > 0);
                      if (!known && goal.saved > 0) {
                        const each = goal.saved / d.persons.length;
                        for (const p of d.persons) d.goalPaid[goal.id][p.id] = each;
                      }
                      goal.saved = Math.round((goal.saved + raw) * 100) / 100;
                      if (payer === "shared") {
                        const each = raw / d.persons.length;
                        for (const p of d.persons) d.goalPaid[goal.id][p.id] = (d.goalPaid[goal.id][p.id] ?? 0) + each;
                      } else d.goalPaid[goal.id][payer] = (d.goalPaid[goal.id][payer] ?? 0) + raw;
                    });
                  setPay((p) => ({ ...p, [g.id]: "" }));
                }}
              >
                <PayerPicker persons={state.persons} value={who[g.id] ?? "shared"} onChange={(p) => p && setWho((prev) => ({ ...prev, [g.id]: p as Payer }))} />
                <input
                  inputMode="decimal"
                  value={pay[g.id] ?? ""}
                  onChange={(e) => setPay((p) => ({ ...p, [g.id]: e.target.value }))}
                  placeholder="wpłacono"
                  className="w-24 rounded-xl border border-line bg-paper px-2 py-1.5 text-sm outline-none"
                />
                <button className="rounded-xl bg-ink px-2.5 py-1.5 text-sm text-paper">Zapisz</button>
              </form>
            </article>
          );
        })}
      </div>

      <SectionTitle
        right={
          <Btn variant="primary" onClick={() => setEditInv({ kind: "Lokata", ownerId: profile === "shared" ? "shared" : profile, goalId: "" })}>
            <Plus size={16} /> Inwestycja
          </Btn>
        }
      >
        Zainwestowane
      </SectionTitle>
      <div className="grid gap-3 md:grid-cols-2">
        {visibleInv.map((i) => {
          const owner = i.ownerId === "shared" ? null : state.persons.find((p) => p.id === i.ownerId);
          const g = state.goals.find((x) => x.id === i.goalId);
          return (
            <article key={i.id} className="rounded-3xl border border-line bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-medium uppercase tracking-wider text-muted">{i.kind}</div>
                  <div className="font-display text-lg font-semibold">{i.name}</div>
                </div>
                <button onClick={() => setEditInv(i)} className="rounded-lg p-1 text-muted hover:bg-line" aria-label="Edytuj">
                  <Pencil size={14} />
                </button>
              </div>
              <div className="mt-2 font-display text-2xl font-bold tabular-nums">{num(i.amount)}</div>
              <ul className="mt-2 space-y-0.5 text-sm text-muted">
                {i.count ? <li>{i.count} szt.</li> : null}
                {i.period ? <li>okres: {i.period}</li> : null}
                {i.rate ? <li>oprocentowanie: {String(i.rate).replace(".", ",")}%</li> : null}
                {i.purpose ? <li>na: {i.purpose}</li> : null}
                <li>kupił: {owner ? `${owner.emoji} ${owner.name}` : `${state.persons.map((p) => p.emoji).join("")} wspólnie`}</li>
                {g && <li>cel: {g.emoji} {g.name}</li>}
              </ul>
            </article>
          );
        })}
        {visibleInv.length === 0 && <p className="text-sm text-muted">Brak inwestycji na tym profilu.</p>}
      </div>

      {editGoal && (
        <EditModal
          title={editGoal.id ? "Edytuj cel" : "Nowy cel"}
          fields={goalFields}
          initial={{ ...editGoal, priority: String(editGoal.priority ?? 2) }}
          onClose={() => setEditGoal(null)}
          onDelete={
            editGoal.id
              ? () =>
                  update((d) => {
                    d.goals = d.goals.filter((g) => g.id !== editGoal.id);
                    d.investments.forEach((i) => {
                      if (i.goalId === editGoal.id) i.goalId = undefined;
                    });
                  })
              : undefined
          }
          onSave={(v) =>
            update((d) => {
              const g: Goal = {
                id: (editGoal.id as string) ?? uid(),
                name: String(v.name || "Cel"),
                emoji: String(v.emoji || "🎯"),
                target: Number(v.target ?? 0),
                saved: Number(v.saved ?? 0),
                monthly: Number(v.monthly ?? 0),
                deadline: v.deadline ? String(v.deadline) : undefined,
                color: String(v.color || CAT_COLORS[0]),
                priority: Number(v.priority ?? 2),
              };
              const i = d.goals.findIndex((x) => x.id === g.id);
              if (i >= 0) d.goals[i] = g;
              else d.goals.push(g);
            })
          }
        />
      )}
      {editInv && (
        <EditModal
          title={editInv.id ? "Edytuj inwestycję" : "Nowa inwestycja"}
          fields={invFields}
          initial={{ ...editInv, goalId: editInv.goalId ?? "", ownerId: editInv.ownerId ?? "shared" }}
          onClose={() => setEditInv(null)}
          onDelete={editInv.id ? () => update((d) => void (d.investments = d.investments.filter((i) => i.id !== editInv.id))) : undefined}
          onSave={(v) =>
            update((d) => {
              const inv: Investment = {
                id: (editInv.id as string) ?? uid(),
                name: String(v.name || v.kind),
                kind: String(v.kind),
                amount: Number(v.amount ?? 0),
                goalId: v.goalId ? String(v.goalId) : undefined,
                ownerId: String(v.ownerId || "shared"),
                count: v.count ? Number(v.count) : undefined,
                period: v.period ? String(v.period) : undefined,
                rate: v.rate ? Number(v.rate) : undefined,
                purpose: v.purpose ? String(v.purpose) : undefined,
              };
              const i = d.investments.findIndex((x) => x.id === inv.id);
              if (i >= 0) d.investments[i] = inv;
              else d.investments.push(inv);
            })
          }
        />
      )}
    </div>
  );
}

function Mini({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wider text-muted">{label}</div>
      <div className={`font-display text-2xl font-bold tabular-nums ${accent ? "text-moss" : ""}`}>{value}</div>
    </div>
  );
}
