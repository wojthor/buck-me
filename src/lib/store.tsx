"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { monthKey, todayDate } from "./calc";
import { ensurePoolPresets, exampleState, migrate } from "./seed";
import type { Owner, Payer, State } from "./types";

const KEY = "buck-me:v2";
const OLD = "buck-me:v1";

type Store = {
  state: State;
  update: (fn: (draft: State) => void) => void;
  replace: (s: State) => void;
  /** oglądany miesiąc (kalendarz, kafelki, checklista) */
  view: { y: number; m: number };
  setView: (v: { y: number; m: number }) => void;
  viewKey: string;
  /** null = nieopłacone */
  setPaid: (key: string, payer: Payer | null) => void;
  /** własny podział rachunku: osoba -> kwota. null czyści i odznacza */
  setSplit: (costId: string, by: Record<string, number> | null) => void;
  /** "shared" albo id osoby */
  profile: Owner;
  setProfile: (p: Owner) => void;
  ready: boolean;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(() => exampleState());
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Owner>("shared");
  const [view, setView] = useState(() => {
    const t = todayDate();
    return { y: t.getFullYear(), m: t.getMonth() };
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD);
      if (raw) setState(migrate(JSON.parse(raw)));
      else
        setState((prev) => {
          const draft = structuredClone(prev);
          ensurePoolPresets(draft);
          return draft;
        });
    } catch {
      /* brak dostępu do localStorage – zostają dane przykładowe */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state, ready]);

  const update = useCallback((fn: (d: State) => void) => {
    setState((prev) => {
      const draft = structuredClone(prev);
      if (!draft.splits) draft.splits = {};
      if (!draft.goalPaid) draft.goalPaid = {};
      if (!draft.occasionPaid) draft.occasionPaid = {};
      if (!draft.paidBy) draft.paidBy = {};
      if (!draft.payments) draft.payments = {};
      fn(draft);
      return draft;
    });
  }, []);

  const viewKey = monthKey(view.y, view.m);

  const setPaid = useCallback(
    (key: string, payer: Payer | null) =>
      update((d) => {
        const list = new Set(d.payments[viewKey] ?? []);
        if (!d.paidBy[viewKey]) d.paidBy[viewKey] = {};
        if (!d.splits[viewKey]) d.splits[viewKey] = {};
        if (payer === null) {
          list.delete(key);
          delete d.paidBy[viewKey][key];
          delete d.splits[viewKey][key];
        } else {
          list.add(key);
          d.paidBy[viewKey][key] = payer;
          const cost = d.costs.find((c) => c.id === key);
          if (cost) d.splits[viewKey][key] = evenSplit(d, cost.amount, cost.ownerId, payer);
        }
        d.payments[viewKey] = [...list];
      }),
    [update, viewKey],
  );

  const setSplit = useCallback(
    (costId: string, by: Record<string, number> | null) =>
      update((d) => {
        const list = new Set(d.payments[viewKey] ?? []);
        if (!d.paidBy[viewKey]) d.paidBy[viewKey] = {};
        if (!d.splits[viewKey]) d.splits[viewKey] = {};
        if (!by) {
          delete d.splits[viewKey][costId];
          list.delete(costId);
          delete d.paidBy[viewKey][costId];
        } else {
          const clean: Record<string, number> = {};
          for (const p of d.persons) clean[p.id] = Math.round((Number(by[p.id]) || 0) * 100) / 100;
          d.splits[viewKey][costId] = clean;
          const positive = d.persons.filter((p) => clean[p.id] > 0);
          if (positive.length === 0) {
            list.delete(costId);
            delete d.paidBy[viewKey][costId];
          } else {
            list.add(costId);
            d.paidBy[viewKey][costId] = positive.length === 1 ? positive[0].id : "shared";
          }
        }
        d.payments[viewKey] = [...list];
      }),
    [update, viewKey],
  );

  const value = useMemo(
    () => ({ state, update, replace: (s: State) => setState(migrate(s)), view, setView, viewKey, setPaid, setSplit, profile, setProfile, ready }),
    [state, update, view, viewKey, setPaid, setSplit, profile, ready],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function evenSplit(d: State, amount: number, ownerId: string, payer: Payer) {
  const by: Record<string, number> = {};
  if (ownerId !== "shared") {
    for (const p of d.persons) by[p.id] = p.id === ownerId ? amount : 0;
    return by;
  }
  if (payer === "shared") {
    const each = Math.round((amount / Math.max(1, d.persons.length)) * 100) / 100;
    for (const p of d.persons) by[p.id] = each;
    return by;
  }
  for (const p of d.persons) by[p.id] = p.id === payer ? amount : 0;
  return by;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside provider");
  return s;
}
