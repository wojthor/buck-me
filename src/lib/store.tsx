"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { monthKey, todayDate } from "./calc";
import { exampleState } from "./seed";
import type { State } from "./types";

const KEY = "buck-me:v1";

type Store = {
  state: State;
  update: (fn: (draft: State) => void) => void;
  replace: (s: State) => void;
  /** oglądany miesiąc (kalendarz, kafelki, checklista) */
  view: { y: number; m: number };
  setView: (v: { y: number; m: number }) => void;
  viewKey: string;
  togglePaid: (key: string) => void;
  ready: boolean;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(() => exampleState());
  const [ready, setReady] = useState(false);
  const [view, setView] = useState(() => {
    const t = todayDate();
    return { y: t.getFullYear(), m: t.getMonth() };
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState(JSON.parse(raw));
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
      fn(draft);
      return draft;
    });
  }, []);

  const viewKey = monthKey(view.y, view.m);

  const togglePaid = useCallback(
    (key: string) =>
      update((d) => {
        const list = d.payments[viewKey] ?? [];
        d.payments[viewKey] = list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
      }),
    [update, viewKey],
  );

  const value = useMemo(
    () => ({ state, update, replace: setState, view, setView, viewKey, togglePaid, ready }),
    [state, update, view, viewKey, togglePaid, ready],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside provider");
  return s;
}
