import { iso, monthKey, nextOccurrence, todayDate } from "./calc";
import type { State } from "./types";

export const CAT_COLORS = [
  "#1f6f4a", "#2563eb", "#c2410c", "#7c3aed", "#b45309", "#0e7490", "#be185d", "#4d7c0f", "#475569",
];
export const PERSON_COLORS = ["#2563eb", "#db2777", "#0d9488", "#7c3aed"];

export function emptyState(): State {
  return {
    version: 1,
    persons: [
      { id: "p1", name: "Ja", color: PERSON_COLORS[0] },
      { id: "p2", name: "Druga osoba", color: PERSON_COLORS[1] },
    ],
    incomes: [],
    categories: [],
    costs: [],
    occasions: [],
    goals: [],
    investments: [],
    payments: {},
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
    { id: "c1", name: "Mieszkanie", emoji: "🏠", color: CAT_COLORS[0], kind: "needs" },
    { id: "c2", name: "Opłaty i rachunki", emoji: "🧾", color: CAT_COLORS[1], kind: "needs" },
    { id: "c3", name: "Transport", emoji: "🚗", color: CAT_COLORS[4], kind: "needs" },
    { id: "c4", name: "Jedzenie i dom", emoji: "🛒", color: CAT_COLORS[7], kind: "needs" },
    { id: "c5", name: "Subskrypcje i przyjemności", emoji: "🎧", color: CAT_COLORS[3], kind: "wants" },
    { id: "c6", name: "Roczne", emoji: "📆", color: CAT_COLORS[5], kind: "needs" },
  ];
  s.costs = [
    { id: "k1", categoryId: "c1", name: "Czynsz", emoji: "🔑", amount: 2400, frequency: "monthly", dueDay: 10, ownerId: "shared" },
    { id: "k2", categoryId: "c1", name: "Prąd", emoji: "💡", amount: 180, frequency: "monthly", dueDay: 15, ownerId: "shared" },
    { id: "k3", categoryId: "c2", name: "Internet", emoji: "🌐", amount: 69, frequency: "monthly", dueDay: 20, ownerId: "shared" },
    { id: "k4", categoryId: "c2", name: "Telefon", emoji: "📱", amount: 45, frequency: "monthly", dueDay: 22, ownerId: "p1" },
    { id: "k5", categoryId: "c2", name: "Telefon", emoji: "📱", amount: 40, frequency: "monthly", dueDay: 22, ownerId: "p2" },
    { id: "k6", categoryId: "c2", name: "Składka do izby", emoji: "🏛️", amount: 120, frequency: "quarterly", dueMonth: 1, dueDay: 15, ownerId: "p1" },
    { id: "k7", categoryId: "c3", name: "Paliwo", emoji: "⛽", amount: 600, frequency: "monthly", ownerId: "shared" },
    { id: "k8", categoryId: "c3", name: "Ubezpieczenie OC/AC", emoji: "🛡️", amount: 1400, frequency: "yearly", dueMonth: 3, dueDay: 5, ownerId: "shared" },
    { id: "k9", categoryId: "c4", name: "Zakupy spożywcze", emoji: "🥦", amount: 2200, frequency: "monthly", ownerId: "shared" },
    { id: "k10", categoryId: "c4", name: "Chemia i dom", emoji: "🧴", amount: 250, frequency: "monthly", ownerId: "shared" },
    { id: "k11", categoryId: "c5", name: "Netflix", emoji: "🎬", amount: 49, frequency: "monthly", dueDay: 3, ownerId: "shared" },
    { id: "k12", categoryId: "c5", name: "Spotify Duo", emoji: "🎵", amount: 37, frequency: "monthly", dueDay: 12, ownerId: "shared" },
    { id: "k13", categoryId: "c5", name: "Program graficzny", emoji: "🎨", amount: 110, frequency: "monthly", dueDay: 1, ownerId: "p2" },
    { id: "k14", categoryId: "c5", name: "Wyjścia i restauracje", emoji: "🍝", amount: 600, frequency: "monthly", ownerId: "shared" },
    { id: "k15", categoryId: "c6", name: "Przegląd auta", emoji: "🔧", amount: 300, frequency: "yearly", dueMonth: 6, ownerId: "shared" },
    { id: "k16", categoryId: "c6", name: "Ubezpieczenie mieszkania", emoji: "🏡", amount: 420, frequency: "yearly", dueMonth: 9, dueDay: 1, ownerId: "shared" },
  ];
  s.occasions = [
    { id: "o1", name: "Boże Narodzenie", emoji: "🎄", kind: "swieta", month: 12, day: 24, yearly: true, budget: 2000, saved: 0 },
    { id: "o2", name: "Wielkanoc", emoji: "🐣", kind: "swieta", month: 4, day: 5, movable: "easter", yearly: true, budget: 500, saved: 0 },
    { id: "o3", name: "Urodziny mamy", emoji: "🎂", kind: "urodziny", month: 2, day: 14, yearly: true, budget: 300, saved: 0 },
    { id: "o4", name: "Nasza rocznica", emoji: "💞", kind: "rocznica", month: 6, day: 21, yearly: true, budget: 800, saved: 0 },
    { id: "o5", name: "Urodziny taty", emoji: "🎁", kind: "urodziny", month: 9, day: 3, yearly: true, budget: 250, saved: 0 },
    { id: "o6", name: "Wesele znajomych", emoji: "💍", kind: "wydarzenie", month: 8, day: 22, yearly: false, year: t.getFullYear() + 1, budget: 1500, saved: 0 },
  ];
  // przykładowo: na święta coś już odłożone
  const xmas = nextOccurrence(s.occasions[0], t);
  if (xmas) {
    s.occasions[0].saved = 1300;
    s.occasions[0].savedFor = iso(xmas);
  }
  const deadline = (yearsAhead: number, m: number) => `${t.getFullYear() + yearsAhead}-${String(m).padStart(2, "0")}`;
  s.goals = [
    { id: "g1", name: "Poduszka finansowa", emoji: "🛟", target: 45000, saved: 18000, monthly: 1200, color: CAT_COLORS[5] },
    { id: "g2", name: "Wkład na mieszkanie", emoji: "🏡", target: 120000, saved: 15000, monthly: 1500, deadline: deadline(3, 6), color: CAT_COLORS[0] },
    { id: "g3", name: "Wakacje", emoji: "🏝️", target: 8000, saved: 2100, monthly: 600, deadline: deadline(1, 7), color: CAT_COLORS[2] },
  ];
  s.investments = [
    { id: "v1", name: "ETF globalny", kind: "ETF", amount: 12400, goalId: "g2" },
    { id: "v2", name: "Obligacje skarbowe", kind: "Obligacje", amount: 10000, goalId: "g1" },
    { id: "v3", name: "Lokata", kind: "Lokata", amount: 3000, goalId: "g3" },
    { id: "v4", name: "Akcje (luźne)", kind: "Akcje", amount: 2500 },
  ];
  const mk = monthKey(t.getFullYear(), t.getMonth());
  s.payments[mk] = ["k13", "k11", "k1"];
  return s;
}
