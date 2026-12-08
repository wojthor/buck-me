"use client";

import { Pencil, Plus, TrendingUp } from "lucide-react";
import { useState } from "react";
import { MONTHS, goalStatus, todayDate, uid, zl } from "@/lib/calc";
import { CAT_COLORS } from "@/lib/seed";
import { useStore } from "@/lib/store";
import type { Goal, Investment } from "@/lib/types";
import { Btn, Card, Chip, EditModal, SectionTitle, Stat, type FieldDef } from "./ui";

const goalFields: FieldDef[] = [
  { key: "emoji", label: "Ikonka", type: "text", half: true },
  { key: "name", label: "Nazwa celu", type: "text", half: true, placeholder: "Mieszkanie, wakacje, poduszka…" },
  { key: "target", label: "Kwota docelowa (zł)", type: "number", half: true },
  { key: "saved", label: "Odłożone gotówką (zł)", type: "number", half: true, hint: "bez inwestycji – te przypisujecie niżej" },
  { key: "monthly", label: "Planowana wpłata / mies. (zł)", type: "number", half: true },
  { key: "deadline", label: "Termin (opcjonalnie)", type: "month", half: true },
  { key: "color", label: "Kolor", type: "color", options: CAT_COLORS.map((c) => ({ value: c, label: c })) },
];

const INV_KINDS = ["ETF", "Akcje", "Obligacje", "Lokata", "Konto oszczędnościowe", "IKE / IKZE", "PPK", "Krypto", "Złoto", "Inne"];

export function Goals() {
  const { state, update } = useStore();
  const today = todayDate();
  const [editGoal, setEditGoal] = useState<Partial<Goal> | null>(null);
  const [editInv, setEditInv] = useState<Partial<Investment> | null>(null);

  const invTotal = state.investments.reduce((a, i) => a + i.amount, 0);
  const savedTotal = state.goals.reduce((a, g) => a + g.saved, 0);
  const monthlyTotal = state.goals.reduce((a, g) => a + g.monthly, 0);

  const invFields: FieldDef[] = [
    { key: "name", label: "Nazwa", type: "text", half: true, placeholder: "np. ETF na S&P 500" },
    { key: "kind", label: "Rodzaj", type: "select", half: true, options: INV_KINDS.map((k) => ({ value: k, label: k })) },
    { key: "amount", label: "Aktualna wartość (zł)", type: "number", half: true },
    {
      key: "goalId",
      label: "Przypisz do celu",
      type: "select",
      half: true,
      options: [{ value: "", label: "— bez celu —" }, ...state.goals.map((g) => ({ value: g.id, label: `${g.emoji} ${g.name}` }))],
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Majątek na celach" value={zl(savedTotal + invTotal)} />
          <Stat label="Gotówka" value={zl(savedTotal)} />
          <Stat label="Zainwestowane" value={zl(invTotal)} accent="var(--color-moss)" />
          <Stat label="Wpłaty / mies." value={zl(monthlyTotal)} />
        </div>
      </Card>

      <SectionTitle
        right={
          <Btn variant="primary" onClick={() => setEditGoal({ emoji: "🎯", target: 10000, saved: 0, monthly: 500, color: CAT_COLORS[state.goals.length % CAT_COLORS.length] })}>
            <Plus size={16} /> Nowy cel
          </Btn>
        }
      >
        Cele
      </SectionTitle>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {state.goals.map((g) => {
          const st = goalStatus(g, state.investments, today);
          const behind = st.required != null && st.remaining > 0 && g.monthly + 1 < st.required;
          const etaDate = st.eta != null ? new Date(today.getFullYear(), today.getMonth() + st.eta, 1) : null;
          const invs = state.investments.filter((i) => i.goalId === g.id);
          return (
            <div key={g.id} className="flex flex-col rounded-2xl border border-line bg-card p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-11 place-items-center rounded-xl text-2xl" style={{ background: `${g.color}1c` }}>
                    {g.emoji}
                  </span>
                  <div>
                    <div className="font-display text-lg font-semibold leading-tight">{g.name}</div>
                    <div className="text-xs text-muted">
                      cel {zl(g.target)}
                      {g.deadline && ` · do ${MONTHS[Number(g.deadline.split("-")[1]) - 1]} ${g.deadline.split("-")[0]}`}
                    </div>
                  </div>
                </div>
                <button onClick={() => setEditGoal(g)} className="rounded-lg p-1.5 text-muted hover:bg-line" aria-label="Edytuj">
                  <Pencil size={14} />
                </button>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="font-display text-3xl font-bold tabular-nums" style={{ color: g.color }}>
                  {Math.round(st.pct * 100)}%
                </span>
                <span className="text-sm tabular-nums text-muted">
                  {zl(st.have)} / {zl(g.target)}
                </span>
              </div>
              {/* pasek dwuczęściowy: gotówka + inwestycje */}
              <div className="mt-1.5 flex h-3.5 overflow-hidden rounded-full bg-line">
                <div className="h-full transition-all duration-700" style={{ width: `${Math.min(100, (g.saved / g.target) * 100)}%`, background: g.color }} />
                <div
                  className="h-full transition-all duration-700"
                  style={{
                    width: `${Math.min(100 - Math.min(100, (g.saved / g.target) * 100), (st.invested / g.target) * 100)}%`,
                    background: `repeating-linear-gradient(135deg, ${g.color} 0 5px, ${g.color}99 5px 10px)`,
                  }}
                />
              </div>
              <div className="mt-1.5 flex gap-3 text-[11px] text-muted">
                <span>gotówka {zl(g.saved)}</span>
                <span>inwestycje {zl(st.invested)}</span>
              </div>

              <div className="mt-3 space-y-1 rounded-xl bg-paper p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">Wpłacacie</span>
                  <b className="tabular-nums">{zl(g.monthly)} / mies.</b>
                </div>
                {st.required != null && st.remaining > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted">Potrzeba na termin</span>
                    <b className={`tabular-nums ${behind ? "text-clay" : "text-moss"}`}>{zl(st.required)} / mies.</b>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted">Osiągniecie</span>
                  <b>
                    {st.remaining <= 0 ? "już teraz 🎉" : etaDate ? `${MONTHS[etaDate.getMonth()]} ${etaDate.getFullYear()} (${st.eta} mies.)` : "— brak wpłat"}
                  </b>
                </div>
              </div>

              {invs.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {invs.map((i) => (
                    <Chip key={i.id} color={g.color}>
                      <TrendingUp size={11} /> {i.name} · {zl(i.amount)}
                    </Chip>
                  ))}
                </div>
              )}

              {g.monthly > 0 && st.remaining > 0 && (
                <button
                  onClick={() => update((d) => void (d.goals.find((x) => x.id === g.id)!.saved += g.monthly))}
                  className="mt-auto pt-3 text-left text-xs font-medium text-moss hover:underline"
                >
                  + zaksięguj wpłatę {zl(g.monthly)}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <SectionTitle
        right={
          <Btn variant="primary" onClick={() => setEditInv({ kind: "ETF", goalId: "" })}>
            <Plus size={16} /> Inwestycja
          </Btn>
        }
      >
        Zainwestowane
      </SectionTitle>
      <Card className="p-0 sm:p-0">
        <div className="divide-y divide-line">
          {state.investments.map((i) => {
            const g = state.goals.find((x) => x.id === i.goalId);
            return (
              <div key={i.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{i.name}</div>
                  <div className="text-xs text-muted">{i.kind}</div>
                </div>
                <div className="font-display text-lg font-semibold tabular-nums">{zl(i.amount)}</div>
                <select
                  value={i.goalId ?? ""}
                  onChange={(e) => update((d) => void (d.investments.find((x) => x.id === i.id)!.goalId = e.target.value || undefined))}
                  className="w-44 shrink-0 rounded-xl border border-line bg-card px-3 py-2 text-sm outline-none focus:border-ink/40"
                  style={g ? { borderColor: g.color, color: g.color } : undefined}
                  aria-label="Cel inwestycji"
                >
                  <option value="">— bez celu —</option>
                  {state.goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.emoji} {g.name}
                    </option>
                  ))}
                </select>
                <button onClick={() => setEditInv(i)} className="rounded-lg p-1.5 text-muted hover:bg-line" aria-label="Edytuj">
                  <Pencil size={14} />
                </button>
              </div>
            );
          })}
          {state.investments.length === 0 && <p className="p-4 text-sm text-muted">Brak inwestycji. Dodajcie je i przypiszcie do celów.</p>}
        </div>
        {state.investments.length > 0 && (
          <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line bg-paper/60 px-4 py-3 text-xs text-muted">
            {[...state.goals, { id: "", name: "bez celu", emoji: "·" }].map((g) => {
              const sum = state.investments.filter((i) => (i.goalId ?? "") === g.id).reduce((a, i) => a + i.amount, 0);
              return sum > 0 ? (
                <span key={g.id || "none"}>
                  {g.emoji} {g.name}: <b className="tabular-nums text-ink">{zl(sum)}</b>
                </span>
              ) : null;
            })}
          </div>
        )}
      </Card>

      {editGoal && (
        <EditModal
          title={editGoal.id ? "Edytuj cel" : "Nowy cel"}
          fields={goalFields}
          initial={editGoal}
          onClose={() => setEditGoal(null)}
          onDelete={
            editGoal.id
              ? () =>
                  update((d) => {
                    d.goals = d.goals.filter((g) => g.id !== editGoal.id);
                    d.investments.forEach((i) => i.goalId === editGoal.id && (i.goalId = undefined));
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
                color: String(v.color),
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
          initial={{ ...editInv, goalId: editInv.goalId ?? "" }}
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
