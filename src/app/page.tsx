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
import type { Owner } from "@/lib/types";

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
  const { ready, view, setView, state, profile, setProfile } = useStore();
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
  const accent = profile === "shared" ? state.jointColor : (state.persons.find((p) => p.id === profile)?.color ?? state.jointColor);
  const me = state.persons.find((p) => p.id === profile);

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 pb-10 sm:px-6" style={{ ["--moss" as string]: accent, ["--color-moss" as string]: accent }}>
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-3xl font-extrabold tracking-tight">
            buck<span className="text-moss">·</span>me
          </span>
          {profile === "shared" ? (
            <span className="hidden text-sm text-muted sm:inline">wspólny budżet</span>
          ) : (
            me && (
              <span className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl" style={{ color: me.color }}>
                {me.name}
              </span>
            )
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full border border-line bg-card p-1">
            <ProfileDot
              active={profile === "shared"}
              label="Wspólne"
              color={state.jointColor}
              onClick={() => setProfile("shared")}
              emoji={
                <span className="flex -space-x-1">
                  {state.persons.map((p) => (
                    <span key={p.id} className="text-base leading-none">
                      {p.emoji}
                    </span>
                  ))}
                </span>
              }
            />
            {state.persons.map((p) => (
              <ProfileDot key={p.id} active={profile === p.id} label={p.name} color={p.color} onClick={() => setProfile(p.id as Owner)} emoji={<span className="text-lg leading-none">{p.emoji}</span>} />
            ))}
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
        </div>
      </header>

      <div className="sticky top-2 z-30 mb-5 flex justify-center">
        <nav className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-card/95 p-1.5 shadow-sm backdrop-blur">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => go(id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition ${tab === id ? "bg-moss text-white" : "text-muted hover:bg-line/70 hover:text-ink"}`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>
      </div>

      <main className={ready ? "" : "opacity-0"}>
        {tab === "pulpit" && <Overview go={go} />}
        {tab === "wydatki" && <Expenses />}
        {tab === "okazje" && <Occasions />}
        {tab === "cele" && <Goals />}
        {tab === "kalendarz" && <CalendarView />}
        {tab === "porady" && <Tips />}
        {tab === "ustawienia" && <Settings />}
      </main>
    </div>
  );
}

function ProfileDot({
  active,
  label,
  color,
  onClick,
  emoji,
}: {
  active: boolean;
  label: string;
  color: string;
  onClick: () => void;
  emoji: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`grid h-9 min-w-9 place-items-center rounded-full px-1.5 ring-offset-2 ring-offset-card transition ${active ? "ring-2" : "opacity-70 hover:opacity-100"}`}
      style={{ background: active ? `${color}22` : "transparent", ["--tw-ring-color" as string]: color, boxShadow: active ? `inset 0 0 0 2px ${color}` : undefined }}
    >
      {emoji}
    </button>
  );
}

export default function Page() {
  return (
    <StoreProvider>
      <App />
    </StoreProvider>
  );
}
