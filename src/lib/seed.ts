import { iso, monthKey, nextOccurrence, todayDate, uid } from "./calc";
import type { Category, CostItem, Section, State } from "./types";

export const CAT_COLORS = [
  "#1f6f4a", "#2563eb", "#c2410c", "#7c3aed", "#b45309", "#0e7490", "#be185d", "#4d7c0f", "#475569",
];
export const PERSON_COLORS = ["#2563eb", "#db2777", "#0d9488", "#7c3aed"];

export const MONTHLY_COLUMNS: { name: string; emoji: string; kind: Category["kind"]; color: string }[] = [
  { name: "Mieszkanie", emoji: "🏠", kind: "needs", color: CAT_COLORS[0] },
  { name: "Transport", emoji: "🚗", kind: "needs", color: CAT_COLORS[4] },
  { name: "Zakupy", emoji: "🛒", kind: "needs", color: CAT_COLORS[7] },
  { name: "Benio", emoji: "🐶", kind: "needs", color: "#b45309" },
  { name: "Subskrypcje", emoji: "🎧", kind: "wants", color: CAT_COLORS[3] },
  { name: "Dodatkowe", emoji: "✨", kind: "wants", color: "#be185d" },
];

function column(id: string, name: string, emoji: string, color: string, kind: Category["kind"], section: Section): Category {
  return { id, name, emoji, color, kind, section };
}

export function defaultCategories(): Category[] {
  return [
    ...MONTHLY_COLUMNS.map((c, i) => column(`col-${i}`, c.name, c.emoji, c.color, c.kind, "monthly")),
    column("col-year", "Roczne", "📆", CAT_COLORS[5], "needs", "yearly"),
  ];
}

export function emptyState(): State {
  return {
    version: 2,
    persons: [
      { id: "p1", name: "Ja", color: PERSON_COLORS[0], emoji: "🙂" },
      { id: "p2", name: "Druga osoba", color: PERSON_COLORS[1], emoji: "🌸" },
    ],
    incomes: [],
    categories: defaultCategories(),
    costs: [],
    occasions: [],
    goals: [],
    investments: [],
    payments: {},
    paidBy: {},
    splits: {},
    goalPaid: {},
    occasionPaid: {},
    jointColor: "#1f6f4a",
  };
}

export function exampleState(): State {
  const t = todayDate();
  const s = emptyState();
  s.incomes = [
    { id: "i1", personId: "p1", name: "Pensja", amount: 7200 },
    { id: "i2", personId: "p2", name: "Pensja", amount: 6100 },
    { id: "i3", personId: "p2", name: "Zlecenia", amount: 800 },
  ];
  s.categories = [
    column("c1", "Mieszkanie", "🏠", CAT_COLORS[0], "needs", "monthly"),
    column("c2", "Transport", "🚗", CAT_COLORS[4], "needs", "monthly"),
    column("c3", "Zakupy", "🛒", CAT_COLORS[7], "needs", "monthly"),
    column("c4", "Benio", "🐶", "#b45309", "needs", "monthly"),
    column("c5", "Subskrypcje", "🎧", CAT_COLORS[3], "wants", "monthly"),
    column("c6", "Dodatkowe", "✨", "#be185d", "wants", "monthly"),
    column("c7", "Roczne", "📆", CAT_COLORS[5], "needs", "yearly"),
  ];
  const costs: CostItem[] = [
    { id: "k1", categoryId: "c1", name: "Czynsz", emoji: "🔑", amount: 2400, frequency: "monthly", dueDay: 10, ownerId: "shared" },
    { id: "k2", categoryId: "c1", name: "Prąd", emoji: "💡", amount: 180, frequency: "monthly", dueDay: 15, ownerId: "shared" },
    { id: "k3", categoryId: "c1", name: "Internet", emoji: "🌐", amount: 69, frequency: "monthly", dueDay: 20, ownerId: "shared" },
    { id: "k4", categoryId: "c1", name: "Telefon", emoji: "📱", amount: 45, frequency: "monthly", dueDay: 22, ownerId: "p1" },
    { id: "k5", categoryId: "c1", name: "Telefon", emoji: "📱", amount: 40, frequency: "monthly", dueDay: 22, ownerId: "p2" },
    { id: "k7", categoryId: "c2", name: "Paliwo", emoji: "⛽", amount: 600, frequency: "monthly", ownerId: "shared" },
    { id: "k9", categoryId: "c3", name: "Zakupy spożywcze", emoji: "🥦", amount: 2200, frequency: "monthly", ownerId: "shared" },
    { id: "k10", categoryId: "c3", name: "Chemia i dom", emoji: "🧴", amount: 250, frequency: "monthly", ownerId: "shared" },
    { id: "k17", categoryId: "c4", name: "Karma", emoji: "🦴", amount: 160, frequency: "monthly", dueDay: 5, ownerId: "shared" },
    { id: "k18", categoryId: "c4", name: "Weterynarz", emoji: "🩺", amount: 90, frequency: "monthly", ownerId: "shared" },
    { id: "k11", categoryId: "c5", name: "Netflix", emoji: "🎬", amount: 49, frequency: "monthly", dueDay: 3, ownerId: "shared" },
    { id: "k12", categoryId: "c5", name: "Spotify Duo", emoji: "🎵", amount: 37, frequency: "monthly", dueDay: 12, ownerId: "shared" },
    { id: "k13", categoryId: "c5", name: "Program graficzny", emoji: "🎨", amount: 110, frequency: "monthly", dueDay: 1, ownerId: "p2" },
    { id: "k14", categoryId: "c6", name: "Wyjścia", emoji: "🍝", amount: 600, frequency: "monthly", ownerId: "shared" },
    { id: "k19", categoryId: "", name: "Kwiaty", emoji: "🌷", amount: 40, frequency: "monthly", ownerId: "shared", pooled: true },
    { id: "k6", categoryId: "c7", name: "Składka do izby", emoji: "🏛️", amount: 120, frequency: "quarterly", dueMonth: 1, dueDay: 15, ownerId: "p1" },
    { id: "k8", categoryId: "c7", name: "Ubezpieczenie OC/AC", emoji: "🛡️", amount: 1400, frequency: "yearly", dueMonth: 3, dueDay: 5, ownerId: "shared" },
    { id: "k15", categoryId: "c7", name: "Przegląd auta", emoji: "🔧", amount: 300, frequency: "yearly", dueMonth: 6, ownerId: "shared" },
    { id: "k16", categoryId: "c7", name: "Ubezpieczenie mieszkania", emoji: "🏡", amount: 420, frequency: "yearly", dueMonth: 9, dueDay: 1, ownerId: "shared" },
  ];
  s.costs = costs;
  s.occasions = [
    { id: "o1", name: "Boże Narodzenie", emoji: "🎄", kind: "swieta", month: 12, day: 24, yearly: true, budget: 2000, saved: 0 },
    { id: "o2", name: "Wielkanoc", emoji: "🐣", kind: "swieta", month: 4, day: 5, movable: "easter", yearly: true, budget: 500, saved: 0 },
    { id: "o3", name: "Urodziny mamy", emoji: "🎂", kind: "urodziny", month: 2, day: 14, yearly: true, budget: 300, saved: 0 },
    { id: "o4", name: "Nasza rocznica", emoji: "💞", kind: "rocznica", month: 6, day: 21, yearly: true, budget: 800, saved: 0 },
    { id: "o5", name: "Urodziny taty", emoji: "🎁", kind: "urodziny", month: 9, day: 3, yearly: true, budget: 250, saved: 0 },
    { id: "o6", name: "Wesele znajomych", emoji: "💍", kind: "wydarzenie", month: 8, day: 22, yearly: false, year: t.getFullYear() + 1, budget: 1500, saved: 0 },
  ];
  const xmas = nextOccurrence(s.occasions[0], t);
  if (xmas) {
    s.occasions[0].saved = 1300;
    s.occasions[0].savedFor = iso(xmas);
  }
  const deadline = (yearsAhead: number, m: number) => `${t.getFullYear() + yearsAhead}-${String(m).padStart(2, "0")}`;
  s.goals = [
    { id: "g1", name: "Poduszka finansowa", emoji: "🛟", target: 45000, saved: 18000, monthly: 1200, color: CAT_COLORS[5], priority: 1 },
    { id: "g2", name: "Wkład na mieszkanie", emoji: "🏡", target: 120000, saved: 15000, monthly: 1500, deadline: deadline(3, 6), color: CAT_COLORS[0], priority: 2 },
    { id: "g3", name: "Wakacje", emoji: "🏝️", target: 8000, saved: 2100, monthly: 600, deadline: deadline(1, 7), color: CAT_COLORS[2], priority: 3 },
  ];
  s.investments = [
    { id: "v1", name: "ETF globalny", kind: "ETF", amount: 12400, goalId: "g2", ownerId: "p2", period: "bez terminu", purpose: "wkład na mieszkanie" },
    { id: "v2", name: "Obligacje skarbowe", kind: "Obligacje", amount: 10000, goalId: "g1", ownerId: "shared", count: 10, period: "4 lata", rate: 6.5, purpose: "poduszka" },
    { id: "v3", name: "Lokata", kind: "Lokata", amount: 3000, goalId: "g3", ownerId: "p1", period: "6 mies.", rate: 4.5, purpose: "wakacje" },
    { id: "v4", name: "Akcje (luźne)", kind: "Akcje", amount: 2500, ownerId: "p2", purpose: "luz" },
  ];
  const mk = monthKey(t.getFullYear(), t.getMonth());
  s.payments[mk] = ["k13", "k11", "k1"];
  s.paidBy[mk] = { k13: "p2", k11: "shared", k1: "p1" };
  s.splits[mk] = {};
  for (const [id, payer] of Object.entries(s.paidBy[mk])) {
    const c = s.costs.find((x) => x.id === id);
    if (!c) continue;
    const by: Record<string, number> = {};
    for (const p of s.persons) {
      if (c.ownerId !== "shared") by[p.id] = p.id === c.ownerId ? c.amount : 0;
      else if (payer === "shared") by[p.id] = c.amount / s.persons.length;
      else by[p.id] = p.id === payer ? c.amount : 0;
    }
    s.splits[mk][id] = by;
  }
  ensurePoolPresets(s);
  return s;
}

/** Starsze zapisy (wersja 1) dostają kolumny, emotikony i pola inwestycji. Wersji 2 nie przestawiamy. */
export function migrate(raw: unknown): State {
  if (!raw || typeof raw !== "object") return exampleState();
  const s = raw as Partial<State>;
  if (!Array.isArray(s.persons) || !Array.isArray(s.costs)) return exampleState();

  const persons = s.persons.map((p, i) => ({
    id: p.id,
    name: p.name || (i === 0 ? "Ja" : "Druga osoba"),
    color: p.color || PERSON_COLORS[i % PERSON_COLORS.length],
    emoji: p.emoji || (i === 0 ? "🙂" : "🌸"),
  }));

  let categories: Category[] = (s.categories ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    emoji: c.emoji || "📦",
    color: c.color || CAT_COLORS[0],
    kind: c.kind === "wants" ? "wants" : "needs",
    section: c.section ?? (/roczn/i.test(c.name) ? "yearly" : "monthly"),
  }));

  let costs: CostItem[] = (s.costs ?? []).map((c) => ({ ...c }));
  const fresh = s.version !== 2;

  if (fresh) {
    const rename: Record<string, { name: string; emoji: string }> = {
      "Jedzenie i dom": { name: "Zakupy", emoji: "🛒" },
      "Subskrypcje i przyjemności": { name: "Subskrypcje", emoji: "🎧" },
    };
    categories = categories.map((c) => (rename[c.name] ? { ...c, ...rename[c.name] } : c));

    const ensure = (name: string, emoji: string, kind: Category["kind"], color: string, section: Section) => {
      if (!categories.some((c) => c.section === section && c.name.toLowerCase() === name.toLowerCase())) {
        categories.push({ id: uid(), name, emoji, color, kind, section });
      }
    };
    for (const col of MONTHLY_COLUMNS) ensure(col.name, col.emoji, col.kind, col.color, "monthly");
    ensure("Roczne", "📆", "needs", CAT_COLORS[5], "yearly");

    const findCol = (name: string, section: Section) =>
      categories.find((c) => c.section === section && c.name.toLowerCase() === name.toLowerCase());
    const mieszkanie = findCol("Mieszkanie", "monthly");
    const dodatkowe = findCol("Dodatkowe", "monthly");
    const roczne = findCol("Roczne", "yearly");
    const bills = categories.find((c) => c.name === "Opłaty i rachunki");
    if (bills && mieszkanie) {
      costs = costs.map((c) => (c.categoryId === bills.id ? { ...c, categoryId: mieszkanie.id } : c));
      categories = categories.filter((c) => c.id !== bills.id);
    }
    if (dodatkowe) {
      costs = costs.map((c) => (/wyjści|restaurac/i.test(c.name) ? { ...c, categoryId: dodatkowe.id } : c));
    }
    if (roczne) {
      costs = costs.map((c) => (c.frequency !== "monthly" ? { ...c, categoryId: roczne.id } : c));
    }
  }

  const next: State = {
    version: 2,
    persons,
    incomes: s.incomes ?? [],
    categories,
    costs,
    occasions: s.occasions ?? [],
    goals: (s.goals ?? []).map((g, i) => ({ ...g, priority: g.priority && g.priority > 0 ? g.priority : i + 1 })),
    investments: (s.investments ?? []).map((i) => {
      const demo: Record<string, Partial<State["investments"][number]>> = {
        v1: { ownerId: "p2", period: "bez terminu", purpose: "wkład na mieszkanie" },
        v2: { ownerId: "shared", count: 10, period: "4 lata", rate: 6.5, purpose: "poduszka" },
        v3: { ownerId: "p1", period: "6 mies.", rate: 4.5, purpose: "wakacje" },
        v4: { ownerId: "p2", purpose: "luz" },
      };
      const extra = demo[i.id];
      const bare = !i.period && !i.purpose && i.rate == null && i.count == null;
      if (extra && bare) return { ...extra, ...i, ...extra, amount: i.amount, name: i.name, kind: i.kind, goalId: i.goalId, id: i.id };
      return { ...i, ownerId: i.ownerId ?? "shared" };
    }),
    payments: s.payments ?? {},
    paidBy: s.paidBy ?? {},
    splits: s.splits ?? {},
    goalPaid: s.goalPaid ?? {},
    occasionPaid: s.occasionPaid ?? {},
    jointColor: s.jointColor || "#1f6f4a",
  };
  for (const [mk, payers] of Object.entries(next.paidBy)) {
    if (!next.splits[mk]) next.splits[mk] = {};
    for (const [id, payer] of Object.entries(payers)) {
      if (next.splits[mk][id]) continue;
      const c = next.costs.find((x) => x.id === id);
      if (!c) continue;
      const by: Record<string, number> = {};
      for (const p of next.persons) {
        if (c.ownerId !== "shared") by[p.id] = p.id === c.ownerId ? c.amount : 0;
        else if (payer === "shared") by[p.id] = Math.round((c.amount / Math.max(1, next.persons.length)) * 100) / 100;
        else by[p.id] = p.id === payer ? c.amount : 0;
      }
      next.splits[mk][id] = by;
    }
  }
  ensurePoolPresets(next);
  return next;
}

const POOL_PRESETS: { name: string; emoji: string; amount: number }[] = [
  { name: "Lekarz", emoji: "🩺", amount: 150 },
  { name: "Fryzjer", emoji: "💇", amount: 80 },
  { name: "Kawa", emoji: "☕", amount: 60 },
  { name: "Taxi", emoji: "🚕", amount: 40 },
  { name: "Prezent", emoji: "🎁", amount: 100 },
];

/** Gotowe dymki w puli — dokładane tylko, gdy takiej nazwy jeszcze nie ma. */
export function ensurePoolPresets(s: State) {
  for (const p of POOL_PRESETS) {
    if (s.costs.some((c) => c.name === p.name)) continue;
    s.costs.push({
      id: uid(),
      categoryId: "",
      name: p.name,
      emoji: p.emoji,
      amount: p.amount,
      frequency: "monthly",
      ownerId: "shared",
      pooled: true,
    });
  }
}
