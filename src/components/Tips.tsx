"use client";

import { AlertTriangle, CheckCircle2, ChevronDown, Lightbulb, OctagonAlert } from "lucide-react";
import { useState } from "react";
import { monthLeftover, num, todayDate } from "@/lib/calc";
import { useStore } from "@/lib/store";
import { type Tip, type TipTab, buildChallenges, buildTips } from "@/lib/tips";
import { Card, DoneMark, StepBar } from "./ui";

const LEVEL = {
  alert: { icon: OctagonAlert, label: "najpierw", color: "#c2410c" },
  warn: { icon: AlertTriangle, label: "ważne", color: "#b45309" },
  idea: { icon: Lightbulb, label: "pomysł", color: "#2563eb" },
  ok: { icon: CheckCircle2, label: "dobrze", color: "#1f6f4a" },
};

const GROUPS: { id: TipTab; title: string }[] = [
  { id: "pulpit", title: "Pulpit" },
  { id: "wydatki", title: "Wydatki" },
  { id: "okazje", title: "Okazje" },
  { id: "cele", title: "Cele" },
  { id: "kalendarz", title: "Kalendarz" },
];

export function TipCard({ t }: { t: Tip }) {
  const L = LEVEL[t.level];
  const Icon = L.icon;
  return (
    <div className="flex gap-3 py-2">
      <Icon size={16} className="mt-0.5 shrink-0" style={{ color: L.color }} />
      <div>
        <div className="text-sm font-semibold">
          <span className="mr-2 text-[10px] font-medium uppercase tracking-wider" style={{ color: L.color }}>
            {L.label}
          </span>
          {t.title}
        </div>
        <div className="mt-0.5 text-sm leading-relaxed text-ink/75">{t.body}</div>
      </div>
    </div>
  );
}

export function Tips() {
  const { state, profile } = useStore();
  const today = todayDate();
  const tips = buildTips(state, today, profile);
  const challenges = buildChallenges(state, today, profile);
  const alerts = tips.filter((t) => t.level === "alert").slice(0, 3);
  const left = monthLeftover(state, today, profile);
  const [open, setOpen] = useState<TipTab | null>("pulpit");

  return (
    <div className="flex flex-col gap-4">
      {alerts.length > 0 && (
        <Card className="border-clay/40">
          <div className="mb-1 text-xs font-medium uppercase tracking-wider text-clay">Alarm</div>
          {alerts.map((t) => (
            <TipCard key={t.id} t={t} />
          ))}
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-12">
      <div className="flex flex-col gap-3 lg:col-span-7">
      {GROUPS.map((g) => {
        const list = tips.filter((t) => t.tab === g.id);
        const shown = open === g.id;
        return (
          <div key={g.id} className="overflow-hidden rounded-3xl border border-line bg-card">
            <button onClick={() => setOpen(shown ? null : g.id)} className="flex w-full items-center justify-between px-4 py-3 text-left">
              <span className="font-display font-semibold">
                {g.title}
                <span className="ml-2 text-sm font-normal text-muted">{list.length}</span>
              </span>
              <ChevronDown size={16} className={`text-muted transition ${shown ? "rotate-180" : ""}`} />
            </button>
            {shown && (
              <div className="divide-y divide-line px-4 pb-2">
                {list.map((t) => (
                  <TipCard key={t.id} t={t} />
                ))}
                {list.length === 0 && <p className="py-3 text-sm text-muted">Tu na razie cicho.</p>}
              </div>
            )}
          </div>
        );
      })}
      <p className="text-[11px] text-muted">Wskazówki wynikają z Waszych liczb. To nie jest doradztwo inwestycyjne.</p>
      </div>
      <div className="flex flex-col gap-3 lg:col-span-5">
        <Card>
          <div className="text-xs font-medium uppercase tracking-wider text-muted">Zostało z {left.label}</div>
          <div className={`mt-1 font-display text-3xl font-bold tabular-nums ${left.left < 0 ? "text-clay" : "text-moss"}`}>{num(left.left)}</div>
          <p className="mt-1 text-sm text-muted">
            {left.left > 0
              ? "Dorzućcie większość do poduszki albo celu z najwyższym priorytetem, a ok. jedną piątą zostawcie luzem."
              : "Poprzedni miesiąc wyszedł ponad plan — w tym miesiącu nie ruszajcie poduszki, tylko przytnijcie dodatkowe."}
          </p>
        </Card>
        {challenges.map((c) => {
          const done = c.id === "extras-cap" ? c.progress > 0 : c.progress >= c.goal;
          return (
            <Card key={c.id}>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{c.title}</div>
                  <p className="mt-1 text-sm text-muted">{c.detail}</p>
                  <div className="mt-2">
                    <StepBar value={c.progress} max={c.goal} steps={c.goal <= 12 ? c.goal : 6} />
                  </div>
                </div>
                <DoneMark done={done} />
              </div>
            </Card>
          );
        })}
      </div>
      </div>
    </div>
  );
}
