"use client";

import { Pencil, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { FREQ, MONTHS, costApplies, costViewAmount, num, payerOf, uid } from "@/lib/calc";
import { CAT_COLORS } from "@/lib/seed";
import { useStore } from "@/lib/store";
import type { Category, CostItem, Payer, Section } from "@/lib/types";
import { Bar, Btn, EditModal, PayerPicker, type FieldDef } from "./ui";

const monthOpts = MONTHS.map((m, i) => ({ value: String(i + 1), label: m }));

function useCostFields(): FieldDef[] {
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
    { key: "dueDay", label: "Dzień płatności", type: "number", half: true, placeholder: "np. 10" },
    {
      key: "categoryId",
      label: "Kolumna",
      type: "select",
      half: true,
      options: state.categories.map((c) => ({ value: c.id, label: `${c.emoji} ${c.name}` })),
    },
    {
      key: "ownerId",
      label: "Czyj wydatek",
      type: "select",
      half: true,
      options: [{ value: "shared", label: "Wspólny" }, ...state.persons.map((p) => ({ value: p.id, label: `${p.emoji} ${p.name}` }))],
    },
  ];
}

export function Expenses() {
  const { state, update, viewKey, setPaid, setSplit, profile } = useStore();
  const [editCost, setEditCost] = useState<Partial<CostItem> | null>(null);
  const [editCat, setEditCat] = useState<Partial<Category> | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const costFields = useCostFields();
  const n = Math.max(1, state.persons.length);

  const visible = (c: CostItem) => costApplies(c, profile);
  const inPool = (c: CostItem) => visible(c) && (c.pooled || !state.categories.some((cat) => cat.id === c.categoryId));

  const moveTo = (id: string, categoryId: string | null) =>
    update((d) => {
      const c = d.costs.find((x) => x.id === id);
      if (!c) return;
      if (!categoryId) {
        c.pooled = true;
        return;
      }
      c.pooled = false;
      c.categoryId = categoryId;
    });

  const onDrop = (e: React.DragEvent, categoryId: string | null) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    if (id) moveTo(id, categoryId);
    setOver(null);
  };

  const paidByPerson = (id: string) =>
    state.costs.filter(visible).reduce((a, c) => {
      const payer = payerOf(state, viewKey, c.id);
      if (!payer) return a;
      const split = state.splits[viewKey]?.[c.id];
      if (split) return a + (split[id] ?? 0);
      if (payer === id) return a + c.amount;
      if (payer === "shared") return a + c.amount / n;
      return a;
    }, 0);

  const bubble = (c: CostItem) => (
    <CostBubble
      key={c.id}
      c={c}
      amount={costViewAmount(c, profile, state, viewKey)}
      payer={payerOf(state, viewKey, c.id)}
      split={state.splits[viewKey]?.[c.id]}
      open={openId === c.id}
      persons={state.persons}
      onOpen={() => {
        if (!payerOf(state, viewKey, c.id)) setPaid(c.id, "shared");
        setOpenId(openId === c.id ? null : c.id);
      }}
      onPayer={(p) => setPaid(c.id, p)}
      onSplit={(by) => setSplit(c.id, by)}
      onEdit={() => setEditCost(c)}
    />
  );

  const columns = (section: Section) => state.categories.filter((c) => c.section === section);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-muted">Opłacone w tym miesiącu</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-moss/10 px-2 py-1 font-medium text-moss">
          {state.persons.map((p) => p.emoji).join("")} {num(state.costs.filter(visible).reduce((a, c) => a + (payerOf(state, viewKey, c.id) === "shared" ? costViewAmount(c, profile, state, viewKey) : 0), 0))}
        </span>
        {state.persons.map((p) => (
          <span key={p.id} className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium" style={{ background: `${p.color}18`, color: p.color }}>
            {p.emoji} {num(profile === "shared" || profile === p.id ? paidByPerson(p.id) : 0)}
          </span>
        ))}
      </div>

      <Pool
        items={state.costs.filter(inPool)}
        over={over === "pool"}
        onDragOver={(e) => {
          e.preventDefault();
          setOver("pool");
        }}
        onDrop={(e) => onDrop(e, null)}
        onLeave={() => setOver(null)}
        onAdd={() => setEditCost({ emoji: "💸", name: "", frequency: "monthly", ownerId: profile === "shared" ? "shared" : profile, pooled: true, categoryId: "" })}
        renderBubble={bubble}
      />

      {(["monthly", "yearly"] as const).map((section) => (
        <section key={section} className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold">{section === "monthly" ? "Miesięczne" : "Roczne"}</h2>
            <Btn
              onClick={() =>
                setEditCat({
                  emoji: "📦",
                  name: "",
                  kind: "needs",
                  section,
                  color: CAT_COLORS[state.categories.length % CAT_COLORS.length],
                })
              }
            >
              <Plus size={15} /> Własna sekcja
            </Btn>
          </div>
          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))" }}>
            {columns(section).map((cat) => {
              const items = state.costs.filter((c) => c.categoryId === cat.id && !c.pooled && visible(c));
              const total = items.reduce((a, c) => a + costViewAmount(c, profile, state, viewKey), 0);
              const paid = items.filter((c) => payerOf(state, viewKey, c.id)).reduce((a, c) => a + costViewAmount(c, profile, state, viewKey), 0);
              return (
                <div
                  key={cat.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOver(cat.id);
                  }}
                  onDragLeave={() => setOver((v) => (v === cat.id ? null : v))}
                  onDrop={(e) => onDrop(e, cat.id)}
                  className={`flex flex-col rounded-3xl border bg-card p-3 ${over === cat.id ? "border-moss" : "border-line"}`}
                >
                  <header className="mb-2 flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-semibold leading-tight">
                      {cat.emoji} {cat.name}
                    </h3>
                    <div className="flex items-start gap-1">
                      <div className="text-right leading-none">
                        <div className="font-display text-2xl font-bold tabular-nums">{num(paid)}</div>
                        <div className="mt-0.5 text-xs tabular-nums text-muted">/ {num(total)}</div>
                      </div>
                      <button className="rounded-lg p-1 text-muted hover:bg-line" onClick={() => setEditCat(cat)} aria-label="Edytuj sekcję">
                        <Pencil size={13} />
                      </button>
                    </div>
                  </header>
                  <Bar value={paid} max={total} height={8} />
                  <div className="mt-3 flex flex-wrap items-start gap-1.5">
                    {items.map(bubble)}
                    <button
                      onClick={() =>
                        setEditCost({
                          emoji: cat.emoji,
                          name: "",
                          frequency: section === "yearly" ? "yearly" : "monthly",
                          categoryId: cat.id,
                          ownerId: profile === "shared" ? "shared" : profile,
                          dueMonth: section === "yearly" ? new Date().getMonth() + 1 : undefined,
                        })
                      }
                      className="inline-flex items-center rounded-full border border-dashed border-ink/25 px-2 py-0.5 text-xs text-muted hover:border-ink/40 hover:text-ink"
                    >
                      + dymek
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {editCost && (
        <EditModal
          title={editCost.id ? "Edytuj dymek" : "Nowy dymek"}
          fields={costFields.filter((f) => !(editCost.pooled && f.key === "categoryId"))}
          initial={{ ...editCost, dueMonth: editCost.dueMonth ? String(editCost.dueMonth) : "1", categoryId: editCost.categoryId || state.categories[0]?.id }}
          onClose={() => setEditCost(null)}
          onDelete={editCost.id ? () => update((d) => void (d.costs = d.costs.filter((c) => c.id !== editCost.id))) : undefined}
          onSave={(v) =>
            update((d) => {
              const item: CostItem = {
                id: (editCost.id as string) ?? uid(),
                categoryId: editCost.pooled ? "" : String(v.categoryId ?? ""),
                name: String(v.name || "Bez nazwy"),
                emoji: String(v.emoji || "💸"),
                amount: Number(v.amount ?? 0),
                frequency: v.frequency as CostItem["frequency"],
                dueDay: v.dueDay ? Math.min(31, Math.max(1, Number(v.dueDay))) : undefined,
                dueMonth: v.frequency !== "monthly" ? Number(v.dueMonth ?? 1) : undefined,
                ownerId: String(v.ownerId),
                pooled: !!editCost.pooled,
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
          title={editCat.id ? "Edytuj sekcję" : "Nowa sekcja"}
          fields={[
            { key: "emoji", label: "Ikonka", type: "text", half: true },
            { key: "name", label: "Nazwa", type: "text", half: true },
            {
              key: "section",
              label: "Gdzie",
              type: "select",
              options: [
                { value: "monthly", label: "Miesięczne" },
                { value: "yearly", label: "Roczne" },
              ],
            },
            {
              key: "kind",
              label: "Rodzaj",
              type: "select",
              options: [
                { value: "needs", label: "Potrzeba" },
                { value: "wants", label: "Przyjemność" },
              ],
            },
            { key: "color", label: "Kolor", type: "color", options: CAT_COLORS.map((c) => ({ value: c, label: c })) },
          ]}
          initial={editCat}
          onClose={() => setEditCat(null)}
          onDelete={
            editCat.id
              ? () =>
                  update((d) => {
                    d.categories = d.categories.filter((c) => c.id !== editCat.id);
                    d.costs.forEach((c) => {
                      if (c.categoryId === editCat.id) c.pooled = true;
                    });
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
                kind: (v.kind as Category["kind"]) || "needs",
                section: (v.section as Section) || editCat.section || "monthly",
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

function Pool({
  items,
  over,
  onDragOver,
  onDrop,
  onLeave,
  onAdd,
  renderBubble,
}: {
  items: CostItem[];
  over: boolean;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onLeave: () => void;
  onAdd: () => void;
  renderBubble: (c: CostItem) => React.ReactNode;
}) {
  return (
    <div onDragOver={onDragOver} onDrop={onDrop} onDragLeave={onLeave} className={`rounded-3xl border border-dashed p-3 ${over ? "border-moss bg-moss/5" : "border-ink/15"}`}>
      <h2 className="mb-2 font-display text-base font-semibold">Pole dymków</h2>
      <div className="flex flex-wrap items-start gap-1.5">
        {items.map(renderBubble)}
        <button type="button" onClick={onAdd} title="Własny koszt" className="inline-flex items-center rounded-full border border-dashed border-ink/30 px-2.5 py-0.5 text-sm text-muted hover:border-ink/50 hover:text-ink">
          +
        </button>
      </div>
    </div>
  );
}

function CostBubble({
  c,
  amount,
  payer,
  split,
  open,
  persons,
  onOpen,
  onPayer,
  onSplit,
  onEdit,
}: {
  c: CostItem;
  amount: number;
  payer: Payer | null;
  split?: Record<string, number>;
  open: boolean;
  persons: { id: string; name: string; emoji: string; color: string }[];
  onOpen: () => void;
  onPayer: (p: Payer | null) => void;
  onSplit: (by: Record<string, number>) => void;
  onEdit: () => void;
}) {
  const paid = payer !== null;
  const fallback = c.ownerId === "shared" ? c.amount / Math.max(1, persons.length) : 0;
  const valueOf = (id: string) => (split && typeof split[id] === "number" ? split[id] : c.ownerId === id ? c.amount : c.ownerId === "shared" ? fallback : 0);
  const [draft, setDraft] = useState<Record<string, string>>({});
  useEffect(() => {
    setDraft({});
  }, [payer]);
  const shown = (id: string) => (draft[c.id + id] !== undefined ? draft[c.id + id] : String(valueOf(id)));
  const commit = (id: string, text: string) => {
    setDraft((prev) => ({ ...prev, [c.id + id]: text }));
    const next = Number(text.replace(",", "."));
    if (text.trim() !== "" && !Number.isFinite(next)) return;
    const by: Record<string, number> = {};
    for (const person of persons) {
      const raw = person.id === id ? text : shown(person.id);
      const n = Number(String(raw).replace(",", "."));
      by[person.id] = Number.isFinite(n) ? n : 0;
    }
    onSplit(by);
  };
  return (
    <div className="inline-flex max-w-full flex-col">
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", c.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen();
          }
        }}
        className={`group inline-flex cursor-grab items-center gap-1 rounded-full border px-2 py-0.5 text-xs active:cursor-grabbing ${paid ? "border-transparent text-white" : "border-ink/15 bg-paper"}`}
        style={paid ? { background: "var(--color-moss)" } : undefined}
      >
        <span className="leading-none">{c.emoji}</span>
        <span className="max-w-[7.5rem] truncate font-medium">{c.name}</span>
        <span className="font-semibold tabular-nums">{num(amount)}</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          className={`rounded-md p-0.5 opacity-0 group-hover:opacity-100 ${paid ? "hover:bg-white/20" : "hover:bg-line"}`}
          aria-label="Edytuj"
        >
          <Pencil size={11} />
        </button>
      </div>
      {open && (
        <div className="mt-1 flex flex-col gap-1">
          <PayerPicker persons={persons} value={payer} onChange={(p) => onPayer(p as Payer | null)} />
          <div className="flex flex-nowrap items-center gap-1">
            {persons.map((p) => (
              <label key={p.id} className="flex items-center gap-0.5 text-[11px]" title={p.name}>
                <span>{p.emoji}</span>
                <input
                  inputMode="decimal"
                  value={shown(p.id)}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => commit(p.id, e.target.value)}
                  className="w-14 rounded-lg border border-line bg-paper px-1 py-0.5 text-ink outline-none"
                />
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
