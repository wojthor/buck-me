"use client";

import { CalendarDays, ChevronLeft, ChevronRight, Gift, LayoutDashboard, Lightbulb, Settings as Cog, Target, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { CalendarView } from "@/components/CalendarView";
import { Expenses } from "@/components/Expenses";
import { Goals } from "@/components/Goals";
import { Occasions } from "@/components/Occasions";
import { Overview } from "@/components/Overview";
import { Settings } from "@/components/Settings";
import { Tips } from "@/components/Tips";
import { MONTHS, todayDate } from "@/lib/calc";
import { StoreProvider, useStore } from "@/lib/store";

const TABS = [
  { id: "pulpit", label: "Pulpit", icon: LayoutDashboard },
  { id: "wydatki", label: "Wydatki", icon: Wallet },
  { id: "okazje", label: "Okazje", icon: Gift },
  { id: "cele", label: "Cele", icon: Target },
  { id: "kalendarz", label: "Kalendarz", icon: CalendarDays },
  { id: "porady", label: "Porady", icon: Lightbulb },
  { id: "ustawienia", label: "Ustawienia", icon: Cog },
];

function App() {
  const { ready, view, setView } = useStore();
  const [tab, setTab] = useState("pulpit");

  useEffect(() => {
    const fromHash = () => {
      const h = location.hash.slice(1);
      if (TABS.some((t) => t.id === h)) setTab(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const go = (id: string) => {
    setTab(id);
    history.replaceState(null, "", `#${id}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const shift = (n: number) => {
    const d = new Date(view.y, view.m + n, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };
  const t = todayDate();
  const isNow = view.y === t.getFullYear() && view.m === t.getMonth();

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 pb-28 sm:px-6 md:pb-12">
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-3xl font-extrabold tracking-tight">
            buck<span className="text-moss">·</span>me
          </span>
          <span className="hidden text-sm text-muted sm:inline">wspólny budżet</span>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-line bg-card p-1">
          <button onClick={() => shift(-1)} className="rounded-full p-1.5 hover:bg-line" aria-label="Poprzedni miesiąc">
            <ChevronLeft size={16} />
          </button>
          <button onClick={() => setView({ y: t.getFullYear(), m: t.getMonth() })} className="min-w-36 px-2 text-center text-sm font-medium capitalize">
            {MONTHS[view.m]} {view.y}
            {!isNow && <span className="ml-1 text-[10px] text-moss">↺</span>}
          </button>
          <button onClick={() => shift(1)} className="rounded-full p-1.5 hover:bg-line" aria-label="Następny miesiąc">
            <ChevronRight size={16} />
          </button>
        </div>
      </header>

      <nav className="sticky top-0 z-30 -mx-4 mb-5 hidden border-b border-line bg-paper/90 px-4 backdrop-blur md:block sm:-mx-6 sm:px-6">
        <div className="flex gap-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => go(id)}
              className={`relative flex items-center gap-1.5 px-3 py-3 text-sm font-medium transition ${tab === id ? "text-ink" : "text-muted hover:text-ink"}`}
            >
              <Icon size={16} />
              {label}
              {tab === id && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-moss" />}
            </button>
          ))}
        </div>
      </nav>

      <main className={ready ? "" : "opacity-0"}>
        {tab === "pulpit" && <Overview go={go} />}
        {tab === "wydatki" && <Expenses />}
        {tab === "okazje" && <Occasions />}
        {tab === "cele" && <Goals />}
        {tab === "kalendarz" && <CalendarView />}
        {tab === "porady" && <Tips />}
        {tab === "ustawienia" && <Settings />}
      </main>

      {/* dolny pasek na telefonie */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-7">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => go(id)} className={`flex flex-col items-center gap-0.5 py-2 text-[10px] ${tab === id ? "text-moss" : "text-muted"}`}>
              <Icon size={19} />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

export default function Page() {
  return (
    <StoreProvider>
      <App />
    </StoreProvider>
  );
}
