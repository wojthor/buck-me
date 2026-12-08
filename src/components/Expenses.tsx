"use client";

import { Check, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { FREQ, MONTHS, isDue, isPaid, monthlyEq, nextDueMonth, uid, zl } from "@/lib/calc";
import { CAT_COLORS } from "@/lib/seed";
import { useStore } from "@/lib/store";
import type { Category, CostItem } from "@/lib/types";
import { Bar, Btn, Chip, EditModal, type FieldDef } from "./ui";

const monthOpts = MONTHS.map((m, i) => ({ value: String(i + 1), label: m }));

export function useCostFields(): FieldDef[] {
  const { state } = useStore();
  return [
    { key: "emoji", label: "Ikonka", type: "text", half: true, placeholder: "🔑" },
    { key: "name", label: "Nazwa", type: "text", half: true, placeholder: "np. Czynsz" },
    { key: "amount", label: "Kwota (zł)", type: "number", half: true },
    {
      key: "frequency",
      label: "Jak często",
      type: "select",
      half: true,
      options: Object.entries(FREQ).map(([k, f]) => ({ value: k, label: f.label })),
    },
    {
      key: "dueMonth",
      label: "Miesiąc płatności",
      type: "select",
      half: true,
      options: monthOpts,
      showIf: (v) => v.frequency !== "monthly",
      hint: "dla kwartalnych / półrocznych: pierwszy miesiąc cyklu",
    },
    { key: "dueDay", label: "Dzień płatności", type: "number", half: true, placeholder: "np. 10", hint: "puste = w ciągu miesiąca" },
    {
      key: "categoryId",
      label: "Kategoria",
      type: "select",
      half: true,
      options: state.categories.map((c) => ({ value: c.id, label: `${c.emoji} ${c.name}` })),
    },
    {
      key: "ownerId",
      label: "Czyj wydatek",
      type: "select",
      half: true,
      options: [{ value: "shared", label: "Wspólny" }, ...state.persons.map((p) => ({ value: p.id, label: `Własny: ${p.name}` }))],
    },
  ];
}

const catFields: FieldDef[] = [
  { key: "emoji", label: "Ikonka", type: "text", half: true },
  { key: "name", label: "Nazwa sekcji", type: "text", half: true, placeholder: "np. Mieszkanie, Roczne…" },
  {
    key: "kind",
    label: "Rodzaj (do zasady 50/30/20)",
    type: "select",
    options: [
      { value: "needs", label: "Potrzeby – rzeczy konieczne" },
      { value: "wants", label: "Przyjemności – da się ograniczyć" },
    ],
  },
  { key: "color", label: "Kolor", type: "color", options: CAT_COLORS.map((c) => ({ value: c, label: c })) },
];

export function Expenses() {
  const { state, update, view, viewKey, togglePaid } = useStore();
  const [filter, setFilter] = useState<string>("all");
  const [editCost, setEditCost] = useState<Partial<CostItem> | null>(null);
  const [editCat, setEditCat] = useState<Partial<Category> | null>(null);
  const costFields = useCostFields();

  const visible = (c: CostItem) => filter === "all" || c.ownerId === filter;
  const ownerName = (id: string) => state.persons.find((p) => p.id === id);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[{ id: "all", name: "Wszystko" }, { id: "shared", name: "Wspólne" }, ...state.persons.map((p) => ({ id: p.id, name: `Własne: ${p.name}` }))].map(
            (f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-3 py-1.5 text-sm transition ${filter === f.id ? "bg-ink text-paper" : "bg-card border border-line hover:bg-line/60"}`}
              >
                {f.name}
              </button>
            ),
          )}
        </div>
        <Btn variant="primary" onClick={() => setEditCat({ emoji: "📦", name: "", kind: "needs", color: CAT_COLORS[state.categories.length % CAT_COLORS.length] })}>
          <Plus size={16} /> Nowa sekcja
        </Btn>
      </div>

      <p className="text-sm text-muted">
        Kliknij kafelek, żeby oznaczyć go jako opłacony w miesiącu <b className="text-ink">{MONTHS[view.m]} {view.y}</b> – checklista w kalendarzu zaznaczy się sama (i odwrotnie).
      </p>

      <div className="grid gap-5 lg:grid-cols-2">
        {state.categories.map((cat) => {
          const items = state.costs.filter((c) => c.categoryId === cat.id && visible(c));
          const monthly = items.reduce((a, c) => a + monthlyEq(c), 0);
          const due = items.filter((c) => isDue(c, view.y, view.m));
          const dueSum = due.reduce((a, c) => a + c.amount, 0);
          const paidSum = due.filter((c) => isPaid(state, viewKey, c.id)).reduce((a, c) => a + c.amount, 0);
          return (
            <section key={cat.id} className="rounded-2xl border border-line bg-card p-4">
              <header className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-10 place-items-center rounded-xl text-xl" style={{ background: `${cat.color}1f` }}>
                    {cat.emoji}
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-semibold leading-tight">{cat.name}</h3>
                    <div className="flex gap-1.5">
                      <Chip color={cat.kind === "needs" ? "#1f6f4a" : "#7c3aed"}>{cat.kind === "needs" ? "potrzeby" : "przyjemności"}</Chip>
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-1">
                  <div className="text-right">
                    <div className="font-display text-xl font-semibold tabular-nums" style={{ color: cat.color }}>
                      {zl(monthly)}
                    </div>
                    <div className="text-[11px] text-muted">średnio / miesiąc</div>
                  </div>
                  <button className="rounded-lg p-1.5 text-muted hover:bg-line" onClick={() => setEditCat(cat)} aria-label="Edytuj sekcję">
                    <Pencil size={14} />
                  </button>
                </div>
              </header>

              {dueSum > 0 && (
                <div className="mb-3">
                  <div className="mb-1 flex justify-between text-xs text-muted">
                    <span>Opłacone w {MONTHS[view.m]}</span>
                    <span className="tabular-nums">
                      {zl(paidSum)} / {zl(dueSum)}
                    </span>
                  </div>
                  <Bar value={paidSum} max={dueSum} color={cat.color} />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {items.map((c) => {
                  const dueNow = isDue(c, view.y, view.m);
                  const paid = dueNow && isPaid(state, viewKey, c.id);
                  const owner = c.ownerId !== "shared" ? ownerName(c.ownerId) : null;
                  const next = !dueNow ? nextDueMonth(c, view.y, view.m) : null;
                  return (
                    <div
                      key={c.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => dueNow && togglePaid(c.id)}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && dueNow && togglePaid(c.id)}
                      className={`group relative flex min-h-[96px] flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                        paid
                          ? "border-transparent text-white"
                          : dueNow
                            ? "cursor-pointer border-line bg-paper hover:border-ink/30"
                            : "border-dashed border-line bg-paper/50 opacity-70"
                      } ${dueNow ? "cursor-pointer" : "cursor-default"}`}
                      style={paid ? { background: cat.color } : undefined}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-lg leading-none">{c.emoji}</span>
                        <span className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditCost(c);
                            }}
                            className={`rounded-md p-1 opacity-0 transition group-hover:opacity-100 focus:opacity-100 ${paid ? "hover:bg-white/20" : "hover:bg-line"}`}
                            aria-label="Edytuj"
                          >
                            <Pencil size={12} />
                          </button>
                          {dueNow && (
                            <span
                              className={`grid size-5 place-items-center rounded-full border ${paid ? "animate-pop border-white bg-white" : "border-ink/25"}`}
                            >
                              {paid && <Check size={13} strokeWidth={3} style={{ color: cat.color }} />}
                            </span>
                          )}
                        </span>
                      </div>
                      <div>
                        <div className="truncate text-sm font-medium leading-tight">{c.name}</div>
                        <div className="font-display text-base font-semibold tabular-nums">
                          {zl(c.amount)}
                          <span className={`ml-0.5 text-[11px] font-normal ${paid ? "text-white/80" : "text-muted"}`}>{FREQ[c.frequency].short}</span>
                        </div>
                        <div className={`mt-0.5 flex flex-wrap gap-1 text-[10px] ${paid ? "text-white/85" : "text-muted"}`}>
                          {owner && (
                            <span className="rounded-full px-1.5" style={{ background: paid ? "rgba(255,255,255,.2)" : `${owner.color}1f`, color: paid ? undefined : owner.color }}>
                              {owner.name}
                            </span>
                          )}
                          {dueNow ? (c.dueDay ? <span>do {c.dueDay}.</span> : null) : <span>następnie: {MONTHS[next!.getMonth()]}</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <button
                  onClick={() =>
                    setEditCost({ emoji: "💸", name: "", amount: undefined, frequency: "monthly", categoryId: cat.id, ownerId: filter !== "all" ? filter : "shared" })
                  }
                  className="flex min-h-[96px] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-ink/20 text-sm text-muted transition hover:border-ink/40 hover:text-ink"
                >
                  <Plus size={18} />
                  Dodaj kafelek
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {editCost && (
        <EditModal
          title={editCost.id ? "Edytuj koszt" : "Nowy kafelek kosztu"}
          fields={costFields}
          initial={{ ...editCost, dueMonth: editCost.dueMonth ? String(editCost.dueMonth) : "1" }}
          onClose={() => setEditCost(null)}
          onDelete={editCost.id ? () => update((d) => void (d.costs = d.costs.filter((c) => c.id !== editCost.id))) : undefined}
          onSave={(v) =>
            update((d) => {
              const item: CostItem = {
                id: (editCost.id as string) ?? uid(),
                categoryId: String(v.categoryId),
                name: String(v.name || "Bez nazwy"),
                emoji: String(v.emoji || "💸"),
                amount: Number(v.amount ?? 0),
                frequency: v.frequency as CostItem["frequency"],
                dueDay: v.dueDay ? Math.min(31, Math.max(1, Number(v.dueDay))) : undefined,
                dueMonth: v.frequency !== "monthly" ? Number(v.dueMonth ?? 1) : undefined,
                ownerId: String(v.ownerId),
              };
              const i = d.costs.findIndex((c) => c.id === item.id);
              if (i >= 0) d.costs[i] = item;
              else d.costs.push(item);
            })
          }
        />
      )}
      {editCat && (
        <EditModal
          title={editCat.id ? "Edytuj sekcję" : "Nowa sekcja kosztów"}
          fields={catFields}
          initial={editCat}
          onClose={() => setEditCat(null)}
          onDelete={
            editCat.id
              ? () =>
                  update((d) => {
                    d.categories = d.categories.filter((c) => c.id !== editCat.id);
                    d.costs = d.costs.filter((c) => c.categoryId !== editCat.id);
                  })
              : undefined
          }
          onSave={(v) =>
            update((d) => {
              const cat: Category = {
                id: (editCat.id as string) ?? uid(),
                name: String(v.name || "Nowa sekcja"),
                emoji: String(v.emoji || "📦"),
                color: String(v.color),
                kind: v.kind as Category["kind"],
              };
              const i = d.categories.findIndex((c) => c.id === cat.id);
              if (i >= 0) d.categories[i] = cat;
              else d.categories.push(cat);
            })
          }
        />
      )}
    </div>
  );
}
