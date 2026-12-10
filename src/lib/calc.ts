import type {
  CostItem,
  Frequency,
  Goal,
  ID,
  Investment,
  Occasion,
  Owner,
  Payer,
  State,
} from "./types";

export const FREQ: Record<Frequency, { label: string; short: string; months: number }> = {
  monthly: { label: "co miesiąc", short: "/mies.", months: 1 },
  quarterly: { label: "co kwartał", short: "/kw.", months: 3 },
  semiannual: { label: "co pół roku", short: "/pół r.", months: 6 },
  yearly: { label: "co rok", short: "/rok", months: 12 },
};

export const MONTHS = [
  "styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec",
  "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień",
];
export const MONTHS_GEN = [
  "stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca",
  "lipca", "sierpnia", "września", "października", "listopada", "grudnia",
];
export const MONTHS_SHORT = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];

const pln = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN", maximumFractionDigits: 0 });
const pln2 = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN", maximumFractionDigits: 2 });
export const zl = (n: number) => pln.format(Math.round(n));
export const zl2 = (n: number) => pln2.format(n);
const numFmt = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 0 });
/** Kwota bez „zł” – w dymkach i skrótach i tak wiadomo, że to złote. */
export const num = (n: number) => numFmt.format(Math.round(n || 0));

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const todayDate = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

export const monthKey = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, "0")}`;
export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const monthsDiff = (a: Date, b: Date) =>
  b.getFullYear() * 12 + b.getMonth() - (a.getFullYear() * 12 + a.getMonth());
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86_400_000);
export const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
export const fmtDate = (d: Date) => `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;

/* ---------- koszty ---------- */

export const monthlyEq = (c: CostItem) => c.amount / FREQ[c.frequency].months;

export function isDue(c: CostItem, y: number, m: number) {
  const n = FREQ[c.frequency].months;
  if (n === 1) return true;
  const start = (c.dueMonth ?? 1) - 1;
  return (((m - start) % n) + n) % n === 0;
}

/** najbliższy miesiąc (od y/m włącznie), w którym koszt jest płatny */
export function nextDueMonth(c: CostItem, y: number, m: number) {
  for (let i = 0; i < 13; i++) {
    const d = new Date(y, m + i, 1);
    if (isDue(c, d.getFullYear(), d.getMonth())) return d;
  }
  return new Date(y, m, 1);
}

/* ---------- okazje ---------- */

export function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, mm = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * mm + 114) / 31);
  const day = ((h + l - 7 * mm + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}

export const occDateInYear = (o: Occasion, y: number) =>
  o.movable === "easter" ? easter(y) : new Date(y, o.month - 1, o.day);

export function nextOccurrence(o: Occasion, from: Date): Date | null {
  if (!o.yearly) {
    const d = new Date(o.year ?? from.getFullYear(), o.month - 1, o.day);
    return d >= from ? d : null;
  }
  let d = occDateInYear(o, from.getFullYear());
  if (d < from) d = occDateInYear(o, from.getFullYear() + 1);
  return d;
}

/** Ile miesięcy zostało na zbieranie: odkładamy w każdym miesiącu PRZED miesiącem okazji
 *  (plus bieżący). Okazja w tym lub przyszłym miesiącu = trzeba mieć wszystko teraz. */
export const savingMonths = (today: Date, date: Date) => Math.max(1, monthsDiff(today, date));

export type OccasionStatus = {
  date: Date | null;
  days: number;
  saved: number;
  savedAtStart: number;
  savedThisMonth: number;
  remaining: number;
  months: number;
  /** ile trzeba odłożyć w bieżącym miesiącu (stałe przez cały miesiąc) */
  monthTarget: number;
  /** ile jeszcze zostało do odłożenia w tym miesiącu */
  leftThisMonth: number;
  /** odłożone na poprzedni termin (już wydane) */
  stale: number;
};

export function occasionStatus(o: Occasion, today: Date): OccasionStatus {
  const date = nextOccurrence(o, today);
  const empty: OccasionStatus = {
    date: null, days: 0, saved: 0, savedAtStart: 0, savedThisMonth: 0, remaining: 0,
    months: 0, monthTarget: 0, leftThisMonth: 0, stale: 0,
  };
  if (!date) return empty;
  const current = !o.savedFor || o.savedFor === iso(date);
  const saved = current ? o.saved : 0;
  const mk = monthKey(today.getFullYear(), today.getMonth());
  const savedThisMonth = current && o.savedMonth?.key === mk ? o.savedMonth.amount : 0;
  const savedAtStart = Math.max(0, saved - savedThisMonth);
  const months = savingMonths(today, date);
  const monthTarget = Math.max(0, o.budget - savedAtStart) / months;
  return {
    date,
    days: daysBetween(today, date),
    saved,
    savedAtStart,
    savedThisMonth,
    remaining: Math.max(0, o.budget - saved),
    months,
    monthTarget,
    leftThisMonth: Math.max(0, monthTarget - savedThisMonth),
    stale: current ? 0 : o.saved,
  };
}

export type ScheduleMonth = { key: string; label: string; total: number; parts: { id: ID; amount: number }[] };

/** Symulacja: ile odkładać na okazje w kolejnych miesiącach, jeśli trzymamy się planu. */
export function occasionSchedule(occasions: Occasion[], today: Date, n = 12): ScheduleMonth[] {
  const out: ScheduleMonth[] = [];
  const state = new Map<ID, { forDate: string; saved: number }>();
  for (const o of occasions) {
    const st = occasionStatus(o, today);
    if (st.date) state.set(o.id, { forDate: iso(st.date), saved: st.savedAtStart });
  }
  for (let i = 0; i < n; i++) {
    const ref = i === 0 ? today : new Date(today.getFullYear(), today.getMonth() + i, 1);
    const month: ScheduleMonth = {
      key: monthKey(ref.getFullYear(), ref.getMonth()),
      label: MONTHS_SHORT[ref.getMonth()],
      total: 0,
      parts: [],
    };
    for (const o of occasions) {
      const date = nextOccurrence(o, ref);
      if (!date) continue;
      let s = state.get(o.id);
      if (!s || s.forDate !== iso(date)) s = { forDate: iso(date), saved: 0 };
      const amount = Math.max(0, o.budget - s.saved) / savingMonths(ref, date);
      s.saved += amount;
      state.set(o.id, s);
      if (amount > 0.5) {
        month.parts.push({ id: o.id, amount });
        month.total += amount;
      }
    }
    out.push(month);
  }
  return out;
}

/* ---------- cele ---------- */

export function goalStatus(g: Goal, investments: Investment[], today: Date) {
  const invested = investments.filter((i) => i.goalId === g.id).reduce((a, i) => a + i.amount, 0);
  const have = g.saved + invested;
  const remaining = Math.max(0, g.target - have);
  let months: number | null = null;
  if (g.deadline) {
    const [y, m] = g.deadline.split("-").map(Number);
    months = Math.max(1, monthsDiff(today, new Date(y, m - 1, 1)));
  }
  const required = months ? remaining / months : null;
  const eta = g.monthly > 0 ? Math.ceil(remaining / g.monthly) : null;
  return { invested, have, remaining, pct: g.target > 0 ? have / g.target : 0, months, required, eta };
}

/* ---------- podsumowanie ---------- */

export function summary(s: State, today: Date) {
  const incomeBy: Record<ID, number> = {};
  for (const p of s.persons) incomeBy[p.id] = 0;
  for (const i of s.incomes) incomeBy[i.personId] = (incomeBy[i.personId] ?? 0) + i.amount;
  const incomeTotal = Object.values(incomeBy).reduce((a, b) => a + b, 0);

  let sharedCosts = 0;
  const ownCosts: Record<ID, number> = {};
  for (const p of s.persons) ownCosts[p.id] = 0;
  let needs = 0, wants = 0;
  for (const c of s.costs) {
    const v = monthlyEq(c);
    if (c.ownerId === "shared") sharedCosts += v;
    else ownCosts[c.ownerId] = (ownCosts[c.ownerId] ?? 0) + v;
    const cat = s.categories.find((x) => x.id === c.categoryId);
    if (cat?.kind === "wants") wants += v;
    else needs += v;
  }
  const costs = sharedCosts + Object.values(ownCosts).reduce((a, b) => a + b, 0);
  const occStatuses = s.occasions.map((o) => ({ o, st: occasionStatus(o, today) }));
  const occasionsMonth = occStatuses.reduce((a, x) => a + x.st.monthTarget, 0);
  const goalsMonthly = s.goals.reduce((a, g) => a + g.monthly, 0);
  const outflow = costs + occasionsMonth + goalsMonthly;
  const free = incomeTotal - outflow;

  const sharedOutflow = sharedCosts + occasionsMonth + goalsMonthly;
  const split = s.persons.map((p) => {
    const inc = incomeBy[p.id] ?? 0;
    const ratio = incomeTotal > 0 ? inc / incomeTotal : 1 / Math.max(1, s.persons.length);
    const share = ratio * sharedOutflow;
    const own = ownCosts[p.id] ?? 0;
    return { person: p, income: inc, ratio, share, own, left: inc - share - own };
  });

  return {
    incomeBy, incomeTotal, sharedCosts, ownCosts, costs, needs, wants,
    occasionsMonth, goalsMonthly, outflow, free, split, sharedOutflow, occStatuses,
  };
}

/* ---------- kalendarz ---------- */

export type Entry = {
  key: string;
  kind: "cost" | "occasion";
  refId: ID;
  name: string;
  emoji: string;
  amount: number;
  day: number | null;
  color: string;
  label: string;
  ownerId: string;
};

export function monthEntries(s: State, y: number, m: number): Entry[] {
  const out: Entry[] = [];
  const dim = daysInMonth(y, m);
  for (const c of s.costs) {
    if (!isDue(c, y, m)) continue;
    const cat = s.categories.find((x) => x.id === c.categoryId);
    out.push({
      key: c.id, kind: "cost", refId: c.id, name: c.name, emoji: c.emoji, amount: c.amount,
      day: c.dueDay ? Math.min(c.dueDay, dim) : null, color: cat?.color ?? "#888",
      label: cat?.name ?? "", ownerId: c.ownerId,
    });
  }
  for (const o of s.occasions) {
    const d = o.yearly ? occDateInYear(o, y) : new Date(o.year ?? y, o.month - 1, o.day);
    if (d.getFullYear() !== y || d.getMonth() !== m) continue;
    out.push({
      key: "occ:" + o.id, kind: "occasion", refId: o.id, name: o.name, emoji: o.emoji, amount: o.budget,
      day: d.getDate(), color: "#c2410c", label: "Okazja", ownerId: "shared",
    });
  }
  return out.sort((a, b) => (a.day ?? 99) - (b.day ?? 99) || a.name.localeCompare(b.name));
}

export const isPaid = (s: State, mk: string, key: string) => !!s.payments[mk]?.includes(key);

export const payerOf = (s: State, mk: string, key: string): Payer | null => {
  if (!isPaid(s, mk, key)) return null;
  return s.paidBy?.[mk]?.[key] ?? "shared";
};

export const personCount = (s: State) => Math.max(1, s.persons.length);

export const isEmergencyGoal = (name: string) => /podusz|awaryj|rezerw|bezpiecz/i.test(name);

/** Czy wydatek widać na danym profilu. Wspólne zostają, cudze własne znikają. */
export function costApplies(c: CostItem, profile: Owner) {
  if (profile === "shared") return true;
  return c.ownerId === "shared" || c.ownerId === profile;
}

/**
 * Kwota kosztu na danym profilu.
 * Wspólny profil widzi cały rachunek. Pojedynczy — połowę, chyba że zapisano,
 * ile ta osoba naprawdę zapłaciła.
 */
export function costViewAmount(c: Pick<CostItem, "id" | "amount" | "ownerId">, profile: Owner, s: State, mk?: string) {
  if (profile === "shared") return c.amount;
  if (c.ownerId !== "shared") return c.ownerId === profile ? c.amount : 0;
  const split = c.id && mk ? s.splits?.[mk]?.[c.id] : undefined;
  if (split && typeof split[profile] === "number") return split[profile];
  return c.amount / personCount(s);
}

export function entryViewAmount(e: { amount: number; ownerId: string; kind: string; refId?: string }, profile: Owner, s: State, mk?: string) {
  if (e.kind === "cost" && e.refId) {
    const c = s.costs.find((x) => x.id === e.refId);
    if (c) return costViewAmount(c, profile, s, mk);
  }
  if (profile === "shared") return e.amount;
  if (e.ownerId === "shared" || e.kind === "occasion") return e.amount / personCount(s);
  return e.amount;
}

/** Część wspólnej skarbonki widoczna na profilu. Bez zapisu wpłat — po równo. */
export function potShare(total: number, paid: Record<string, number> | undefined, profile: Owner, s: State) {
  if (profile === "shared") return total;
  const n = personCount(s);
  if (paid && Object.values(paid).some((v) => v > 0)) return paid[profile] ?? 0;
  return total / n;
}

/** Wydatki niezbędne w konkretnym miesiącu (pełne rachunki, nie średnia). */
export function monthEssentials(s: State, y: number, m: number) {
  let sum = 0;
  for (const c of s.costs) {
    if (c.pooled) continue;
    const cat = s.categories.find((x) => x.id === c.categoryId);
    if (cat?.kind === "wants") continue;
    if (!isDue(c, y, m)) continue;
    sum += c.amount;
  }
  return sum;
}

/**
 * Poduszka ma pokrywać najbliższe miesiące życia, także te droższe.
 * Jeśli za kilka miesięcy koszty wzrosną, wyliczona wpłata jest taka,
 * żeby do tego czasu poduszka już to udźwignęła.
 */
export function cushionPlan(s: State, today: Date, horizon = 6) {
  const series = Array.from({ length: horizon * 2 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
    return monthEssentials(s, d.getFullYear(), d.getMonth());
  });
  const windowSum = (start: number) => series.slice(start, start + horizon).reduce((a, b) => a + b, 0);
  const goal = s.goals.find((g) => isEmergencyGoal(g.name));
  const have = goal ? goalStatus(goal, s.investments, today).have : 0;
  // Cel = najdroższe zbliżające się 6 miesięcy, nie tylko bieżące.
  // Wpłatę rozkładamy równo, żeby poduszka nadążyła zanim życie podrożeje.
  let adequate = windowSum(0);
  let tightIn = 0;
  for (let start = 1; start <= horizon; start++) {
    const w = windowSum(start);
    if (w > adequate + 1) {
      adequate = w;
      tightIn = start;
    }
  }
  const monthly = Math.max(0, adequate - have) / horizon;
  const upcoming = series.slice(0, horizon).map((amount, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
    return { label: MONTHS_SHORT[d.getMonth()], amount };
  });
  return { adequate, have, monthly, tightIn, upcoming, goal };
}

/** Te same liczby co `summary`, ale z perspektywy jednej osoby (wspólne na głowę). */
export function viewedSummary(s: State, today: Date, profile: Owner = "shared", mk?: string) {
  const full = summary(s, today);
  if (profile === "shared") return full;
  const key = mk ?? monthKey(today.getFullYear(), today.getMonth());
  const income = full.incomeBy[profile] ?? 0;
  let needs = 0;
  let wants = 0;
  let costs = 0;
  let sharedCosts = 0;
  let own = 0;
  for (const c of s.costs) {
    if (!costApplies(c, profile)) continue;
    const shown = costViewAmount(c, profile, s, key);
    const share = c.amount > 0 ? monthlyEq(c) * (shown / c.amount) : 0;
    costs += share;
    if (c.ownerId === "shared") sharedCosts += share;
    else own += share;
    const cat = s.categories.find((x) => x.id === c.categoryId);
    if (cat?.kind === "wants") wants += share;
    else needs += share;
  }
  const n = personCount(s);
  const occasionsMonth = full.occasionsMonth / n;
  const goalsMonthly = full.goalsMonthly / n;
  const outflow = costs + occasionsMonth + goalsMonthly;
  return {
    ...full,
    incomeTotal: income,
    sharedCosts,
    costs,
    needs,
    wants,
    occasionsMonth,
    goalsMonthly,
    outflow,
    free: income - outflow,
    ownCosts: { ...full.ownCosts, [profile]: own },
  };
}

/** Zostaje z poprzedniego miesiąca: dochód minus opłacone rachunki, okazje i wpłaty na cele. */
export function monthLeftover(s: State, today: Date, profile: Owner = "shared") {
  const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const y = prev.getFullYear();
  const m = prev.getMonth();
  const mk = monthKey(y, m);
  const full = summary(s, today);
  const entries = monthEntries(s, y, m).filter((e) => e.kind === "cost");
  const paidEntries = entries.filter((e) => isPaid(s, mk, e.key));
  const spent = (paidEntries.length ? paidEntries : entries).reduce((a, e) => a + e.amount, 0);
  const occ = s.occasions.reduce((a, o) => a + (o.savedMonth?.key === mk ? o.savedMonth.amount : 0), 0);
  const goals = s.goals.reduce((a, g) => a + g.monthly, 0);
  const n = personCount(s);
  const income = profile === "shared" ? full.incomeTotal : (full.incomeBy[profile] ?? 0);
  const scale = profile === "shared" ? 1 : 1 / n;
  const left = income - (spent + occ + goals) * scale;
  return { left, label: MONTHS[m], spent: spent * scale, occ: occ * scale, goals: goals * scale };
}
