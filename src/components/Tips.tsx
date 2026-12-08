"use client";

import { AlertTriangle, CheckCircle2, Lightbulb, OctagonAlert } from "lucide-react";
import { goalStatus, monthlyEq, summary, todayDate, zl } from "@/lib/calc";
import { useStore } from "@/lib/store";
import { type Tip, buildTips } from "@/lib/tips";
import { Card, SectionTitle } from "./ui";

const LEVEL = {
  alert: { icon: OctagonAlert, color: "#c2410c", bg: "#c2410c12" },
  warn: { icon: AlertTriangle, color: "#b45309", bg: "#e0a82e1c" },
  idea: { icon: Lightbulb, color: "#2563eb", bg: "#2563eb10" },
  ok: { icon: CheckCircle2, color: "#1f6f4a", bg: "#1f6f4a12" },
};

export function TipCard({ t }: { t: Tip }) {
  const L = LEVEL[t.level];
  const Icon = L.icon;
  return (
    <div className="flex gap-3 rounded-xl p-3" style={{ background: L.bg }}>
      <Icon size={18} className="mt-0.5 shrink-0" style={{ color: L.color }} />
      <div>
        <div className="text-sm font-semibold">{t.title}</div>
        <div className="mt-0.5 text-sm leading-relaxed text-ink/75">{t.body}</div>
      </div>
    </div>
  );
}

export function Tips() {
  const { state } = useStore();
  const today = todayDate();
  const tips = buildTips(state, today);
  const sm = summary(state, today);
  const inc = Math.max(1, sm.incomeTotal);
  const savings = sm.goalsMonthly + Math.max(0, sm.free);

  const rule = [
    { label: "Potrzeby", now: sm.needs, ideal: 0.5, color: "#1f6f4a" },
    { label: "Przyjemności", now: sm.wants, ideal: 0.3, color: "#7c3aed" },
    { label: "Oszczędności i cele", now: savings + sm.occasionsMonth, ideal: 0.2, color: "#e0a82e" },
  ];

  // plan przelewów po wypłacie
  const monthlyShared = state.costs.filter((c) => c.ownerId === "shared" && c.frequency === "monthly").reduce((a, c) => a + c.amount, 0);
  const irregular = state.costs.filter((c) => c.frequency !== "monthly").reduce((a, c) => a + monthlyEq(c), 0);
  const transfers = [
    { name: "Konto wspólne – rachunki i życie", amount: monthlyShared, note: "czynsz, opłaty, jedzenie, paliwo" },
    { name: "Subkonto „roczne”", amount: irregular, note: "ubezpieczenia, przeglądy, składki kwartalne" },
    { name: "Subkonto „okazje”", amount: sm.occasionsMonth, note: "prezenty i święta – kwota z planu na ten miesiąc" },
    ...state.goals.map((g) => {
      const st = goalStatus(g, state.investments, today);
      return { name: `${g.emoji} ${g.name}`, amount: st.remaining > 0 ? g.monthly : 0, note: st.remaining > 0 ? "cel" : "cel osiągnięty – wstrzymajcie" };
    }),
  ].filter((t) => t.amount > 0);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="space-y-2 lg:col-span-7">
        <SectionTitle>Propozycje zmian</SectionTitle>
        {tips.map((t) => (
          <TipCard key={t.id} t={t} />
        ))}
        <p className="pt-2 text-[11px] text-muted">
          Wskazówki są ogólne i wynikają z Waszych liczb – to nie jest doradztwo inwestycyjne ani podatkowe.
        </p>
      </div>

      <div className="space-y-5 lg:col-span-5">
        <Card>
          <SectionTitle>Zasada 50 / 30 / 20</SectionTitle>
          <div className="space-y-4">
            {rule.map((r) => {
              const pct = r.now / inc;
              return (
                <div key={r.label}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium">{r.label}</span>
                    <span className="tabular-nums">
                      <b style={{ color: r.color }}>{Math.round(pct * 100)}%</b>
                      <span className="text-muted"> / cel {r.ideal * 100}%</span>
                    </span>
                  </div>
                  <div className="relative h-3 rounded-full bg-line">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, pct * 100)}%`, background: r.color }} />
                    <div className="absolute top-[-3px] h-[18px] w-0.5 rounded bg-ink" style={{ left: `${r.ideal * 100}%` }} title="cel" />
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted">
                    {zl(r.now)} vs {zl(inc * r.ideal)}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <SectionTitle>Plan przelewów po wypłacie</SectionTitle>
          <p className="mb-3 text-xs text-muted">Ustawcie te przelewy jako stałe zlecenia dzień po wypłacie – reszta zostaje do wydania bez wyrzutów sumienia.</p>
          <ul className="divide-y divide-line text-sm">
            {transfers.map((t) => (
              <li key={t.name} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <div className="font-medium">{t.name}</div>
                  <div className="text-[11px] text-muted">{t.note}</div>
                </div>
                <b className="tabular-nums">{zl(t.amount)}</b>
              </li>
            ))}
            {state.persons.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <div className="font-medium" style={{ color: p.color }}>
                    Własne: {p.name}
                  </div>
                  <div className="text-[11px] text-muted">własne opłaty i kieszonkowe</div>
                </div>
                <b className="tabular-nums">{zl(Math.max(0, sm.split.find((x) => x.person.id === p.id)?.left ?? 0) + (sm.ownCosts[p.id] ?? 0))}</b>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionTitle>Kto ile dokłada</SectionTitle>
          <p className="mb-3 text-xs text-muted">Wspólne koszty, okazje i cele dzielone proporcjonalnie do dochodów.</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-muted">
                <th className="pb-1 font-medium">Osoba</th>
                <th className="pb-1 text-right font-medium">Dochód</th>
                <th className="pb-1 text-right font-medium">Do wspólnego</th>
                <th className="pb-1 text-right font-medium">Zostaje</th>
              </tr>
            </thead>
            <tbody>
              {sm.split.map((x) => (
                <tr key={x.person.id} className="border-t border-line">
                  <td className="py-1.5 font-medium" style={{ color: x.person.color }}>
                    {x.person.name}
                  </td>
                  <td className="py-1.5 text-right tabular-nums">{zl(x.income)}</td>
                  <td className="py-1.5 text-right tabular-nums">
                    {zl(x.share)} <span className="text-[11px] text-muted">({Math.round(x.ratio * 100)}%)</span>
                  </td>
                  <td className={`py-1.5 text-right font-semibold tabular-nums ${x.left < 0 ? "text-clay" : "text-moss"}`}>{zl(x.left)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}
