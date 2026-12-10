import {
  fmtDate,
  goalStatus,
  isEmergencyGoal,
  isPaid,
  monthEntries,
  monthKey,
  monthLeftover,
  costViewAmount,
  monthlyEq,
  nextDueMonth,
  num,
  viewedSummary,
  zl,
  MONTHS,
} from "./calc";
import type { Owner, State } from "./types";

export type TipTab = "pulpit" | "wydatki" | "okazje" | "cele" | "kalendarz";

export type Tip = {
  id: string;
  level: "alert" | "warn" | "idea" | "ok";
  title: string;
  body: string;
  tab: TipTab;
  /** 1 = zróbcie to najpierw */
  priority: number;
};

export type Challenge = {
  id: string;
  title: string;
  detail: string;
  progress: number;
  goal: number;
  tab: TipTab;
};

const LEVEL_PRIORITY = { alert: 1, warn: 2, idea: 3, ok: 4 };

function tabOf(id: string): TipTab {
  if (id.startsWith("occ")) return "okazje";
  if (id.startsWith("goal") || id.startsWith("cushion") || id === "loose-inv") return "cele";
  if (id === "overdue") return "kalendarz";
  if (id === "needs" || id === "wants" || id === "subs" || id === "irregular") return "wydatki";
  return "pulpit";
}

export function buildTips(s: State, today: Date, profile: Owner = "shared"): Tip[] {
  const out: Omit<Tip, "tab" | "priority">[] = [];
  const sm = viewedSummary(s, today, profile);
  const inc = sm.incomeTotal;
  const n = Math.max(1, s.persons.length);
  const part = (v: number) => (profile === "shared" ? v : v / n);

  const finish = (list: Omit<Tip, "tab" | "priority">[]): Tip[] => {
    const order = { alert: 0, warn: 1, idea: 2, ok: 3 };
    return list
      .sort((a, b) => order[a.level] - order[b.level])
      .map((t) => ({ ...t, tab: tabOf(t.id), priority: LEVEL_PRIORITY[t.level] }));
  };

  if (inc <= 0) {
    out.push({ id: "noinc", level: "alert", title: "Wpiszcie dochody", body: "Bez dochodów nie policzę, ile Wam zostaje ani jak rozłożyć pieniądze. Dodajcie je na Pulpicie." });
    return finish(out);
  }

  // 1. deficyt / nadwyżka
  if (sm.free < 0) {
    const cuttable = s.costs
      .filter((c) => s.categories.find((k) => k.id === c.categoryId)?.kind === "wants")
      .sort((a, b) => monthlyEq(b) - monthlyEq(a))
      .slice(0, 3)
      .map((c) => `${c.name} (${zl(monthlyEq(c))})`);
    out.push({
      id: "deficit",
      level: "alert",
      title: `Plan przekracza dochody o ${zl(-sm.free)} / mies.`,
      body:
        `Koszty, okazje i wpłaty na cele są wyższe niż to, co zarabiacie. Najpierw obniżcie wpłaty na cele bez terminu, potem przejrzyjcie przyjemności` +
        (cuttable.length ? `: ${cuttable.join(", ")}.` : "."),
    });
  }

  // 2. przeterminowane w bieżącym miesiącu
  const mk = monthKey(today.getFullYear(), today.getMonth());
  const overdue = monthEntries(s, today.getFullYear(), today.getMonth()).filter(
    (e) => e.kind === "cost" && e.day && e.day < today.getDate() && !isPaid(s, mk, e.key),
  );
  if (overdue.length) {
    out.push({
      id: "overdue",
      level: "alert",
      title: `${overdue.length} ${overdue.length === 1 ? "płatność po terminie" : "płatności po terminie"}`,
      body: `${overdue.map((e) => `${e.name} (${e.day}.)`).join(", ")} – opłaćcie albo odhaczcie, jeśli już poszło.`,
    });
  }

  // 3. stopa oszczędności
  const saving = sm.goalsMonthly + Math.max(0, sm.free);
  const rate = saving / inc;
  if (rate < 0.1) {
    out.push({
      id: "rate",
      level: "warn",
      title: `Odkładacie tylko ${Math.round(rate * 100)}% dochodu`,
      body: `Dobry punkt startowy to 15–20%, czyli ${zl(inc * 0.15)}–${zl(inc * 0.2)} / mies. Ustawcie stały przelew na cele zaraz po wypłacie – to, czego nie widać na koncie, łatwiej nie wydać.`,
    });
  } else if (rate >= 0.2) {
    out.push({
      id: "rate",
      level: "ok",
      title: `Świetnie – odkładacie ${Math.round(rate * 100)}% dochodu`,
      body: "To poziom, który pozwala jednocześnie budować poduszkę i realizować większe cele. Pilnujcie, żeby podwyżki szły w połowie na cele, a nie tylko w wydatki.",
    });
  }

  // 4. 50/30/20
  const needsPct = sm.needs / inc;
  const wantsPct = sm.wants / inc;
  if (needsPct > 0.55) {
    out.push({
      id: "needs",
      level: "warn",
      title: `Potrzeby zjadają ${Math.round(needsPct * 100)}% dochodu`,
      body: `W modelu 50/30/20 to ok. połowa (${zl(inc * 0.5)}). Największe koszty stałe warto renegocjować raz w roku: ubezpieczenia, internet, telefon, energia – porównanie ofert to często kilkaset zł rocznie.`,
    });
  }
  if (wantsPct > 0.3) {
    out.push({
      id: "wants",
      level: "warn",
      title: `Przyjemności to ${Math.round(wantsPct * 100)}% dochodu`,
      body: `Celujcie w maks. 30% (${zl(inc * 0.3)}). Spróbujcie miesięcznego limitu na wyjścia/zakupy z osobnej karty – gdy się skończy, czekacie do kolejnego miesiąca.`,
    });
  }

  // 5. poduszka finansowa
  const essentials = sm.needs;
  const cushion = s.goals.find((g) => isEmergencyGoal(g.name));
  if (!cushion) {
    out.push({
      id: "cushion",
      level: "idea",
      title: "Załóżcie poduszkę finansową",
      body: `Na start 3 miesiące kosztów niezbędnych (${zl(essentials * 3)}), docelowo 6 (${zl(essentials * 6)}). Trzymajcie ją na osobnym, łatwo dostępnym koncie oszczędnościowym.`,
    });
  } else {
    const st = goalStatus(cushion, s.investments, today);
    if (cushion.target < essentials * 3) {
      out.push({
        id: "cushion-low",
        level: "warn",
        title: "Poduszka jest za mała",
        body: `Cel ${zl(cushion.target)} pokrywa mniej niż 3 miesiące kosztów niezbędnych. Podnieście go do min. ${zl(essentials * 3)} (lepiej ${zl(essentials * 6)}).`,
      });
    } else if (st.remaining <= 0) {
      out.push({
        id: "cushion-full",
        level: "ok",
        title: "Poduszka pełna",
        body: `Możecie przekierować ${zl(cushion.monthly)} / mies. z poduszki na pozostałe cele. Wracajcie do niej tylko, gdy ją naruszycie albo wzrosną koszty.`,
      });
    } else {
      const covers = essentials > 0 ? st.have / essentials : 0;
      out.push({
        id: "cushion-progress",
        level: "idea",
        title: `Poduszka starczy na ${covers.toFixed(1).replace(".", ",")} mies. życia`,
        body:
          covers < 3
            ? `Dopóki nie przekroczy 3 miesięcy (${zl(essentials * 3)}), traktujcie ją priorytetowo przed wakacjami i zachciankami.`
            : `Minimum (3 mies.) jest. Kolejny krok to 6 miesięcy (${zl(essentials * 6)}) – wtedy spokojnie można zwolnić wpłaty i przerzucić je na inne cele.`,
      });
    }
  }

  // 6. koszty nieregularne -> subkonto
  const irregular = s.costs.filter((c) => c.frequency !== "monthly");
  if (irregular.length) {
    const perMonth = irregular.reduce((a, c) => a + monthlyEq(c), 0);
    const next = irregular
      .map((c) => ({ c, d: nextDueMonth(c, today.getFullYear(), today.getMonth()) }))
      .sort((a, b) => a.d.getTime() - b.d.getTime())[0];
    out.push({
      id: "irregular",
      level: "idea",
      title: `Odkładajcie ${zl(perMonth)} / mies. na opłaty nieregularne`,
      body: `Macie ${irregular.length} opłat kwartalnych/rocznych. Osobne subkonto i stały przelew sprawią, że nie zaskoczą Was w jednym miesiącu. Najbliższa: ${next.c.name} – ${zl(next.c.amount)} (${MONTHS[next.d.getMonth()]}).`,
    });
  }

  // 7. okazje
  const occ = sm.occStatuses.filter((x) => x.st.date);
  const yearlyBudget = s.occasions.filter((o) => o.yearly).reduce((a, o) => a + o.budget, 0);
  if (sm.occasionsMonth > inc * 0.1) {
    const top = [...occ].sort((a, b) => b.st.monthTarget - a.st.monthTarget)[0];
    out.push({
      id: "occ-spike",
      level: "warn",
      title: `Okazje wymagają w tym miesiącu ${zl(sm.occasionsMonth)}`,
      body: `Głównie przez: ${top.o.emoji} ${top.o.name} (${fmtDate(top.st.date!)}, brakuje ${zl(top.st.remaining)}). Na przyszłość: wszystkie coroczne okazje to ${zl(yearlyBudget)} rocznie – zaczynając odkładać zaraz po każdej z nich, wychodzi ok. ${zl(yearlyBudget / 12)} / mies. bez skoków.`,
    });
  }
  const soon = occ.filter((x) => x.st.days <= 45 && x.st.remaining > 0);
  for (const x of soon.slice(0, 2)) {
    out.push({
      id: "occ-soon-" + x.o.id,
      level: x.st.days <= 14 ? "alert" : "warn",
      title: `${x.o.emoji} ${x.o.name} za ${x.st.days} dni`,
      body: `Budżet ${zl(part(x.o.budget))}, odłożone ${zl(part(x.st.saved))} – brakuje ${zl(part(x.st.remaining))}. Jeśli to za dużo naraz, zmniejszcie budżet prezentów albo umówcie się w rodzinie na losowanie jednej osoby.`,
    });
  }

  // 8. cele z terminem
  for (const g of s.goals) {
    const st = goalStatus(g, s.investments, today);
    const required = st.required != null ? part(st.required) : null;
    const monthly = part(g.monthly);
    if (required != null && st.remaining > 0 && monthly + 1 < required) {
      const gap = required - monthly;
      out.push({
        id: "goal-" + g.id,
        level: "warn",
        title: `${g.emoji} ${g.name}: nie zdążycie na termin`,
        body: `Do ${g.deadline} potrzeba ${zl(required)} / mies., a planujecie ${zl(monthly)} (brakuje ${zl(gap)}). ${
          sm.free >= gap ? `Możecie dołożyć to z wolnych środków (${zl(sm.free)}).` : "Przesuńcie termin albo obniżcie kwotę docelową."
        }`,
      });
    }
  }

  // 9. wolne środki – propozycja podziału
  if (sm.free > inc * 0.03) {
    const cushionSt = cushion ? goalStatus(cushion, s.investments, today) : null;
    const others = s.goals
      .filter((g) => g !== cushion)
      .map((g) => ({ g, st: goalStatus(g, s.investments, today) }))
      .filter((x) => x.st.remaining > 0)
      .map((x) => ({ ...x, gap: x.st.required != null ? x.st.required - x.g.monthly : 0 }))
      // najpierw cele, które nie zdążą na termin, potem te z najbliższym terminem
      .sort((a, b) => (b.gap > 1 ? 1 : 0) - (a.gap > 1 ? 1 : 0) || (a.st.months ?? 999) - (b.st.months ?? 999));
    const parts: string[] = [];
    let rest = sm.free;
    const buffer = Math.round(rest * 0.2);
    rest -= buffer;
    if (cushion && cushionSt && cushionSt.remaining > 0) {
      const a = Math.round(rest * 0.5);
      parts.push(`${zl(a)} → ${cushion.emoji} ${cushion.name}`);
      rest -= a;
    }
    if (others[0]) parts.push(`${zl(rest)} → ${others[0].g.emoji} ${others[0].g.name}`);
    else parts.push(`${zl(rest)} → nowy cel albo długoterminowe oszczędzanie`);
    parts.push(`${zl(buffer)} zostaje jako luz na nieprzewidziane`);
    out.push({
      id: "free",
      level: "idea",
      title: `Macie ${zl(sm.free)} / mies. bez przydziału`,
      body: `Niezaplanowane pieniądze zwykle „rozpływają się”. Propozycja: ${parts.join("; ")}.`,
    });
  }

  // 10. subskrypcje
  const subs = s.costs.filter((c) => c.frequency === "monthly" && c.amount < 150 && s.categories.find((k) => k.id === c.categoryId)?.kind === "wants");
  if (subs.length >= 3) {
    const yearly = subs.reduce((a, c) => a + c.amount * 12, 0);
    out.push({
      id: "subs",
      level: "idea",
      title: `Przegląd subskrypcji: ${zl(yearly)} rocznie`,
      body: `${subs.map((c) => c.name).join(", ")}. Raz na kwartał sprawdźcie, z czego naprawdę korzystacie – część usług można rotować (miesiąc jedna, miesiąc druga).`,
    });
  }

  // 11. inwestycje bez celu
  const loose = s.investments.filter((i) => !i.goalId || !s.goals.some((g) => g.id === i.goalId));
  if (loose.length) {
    out.push({
      id: "loose-inv",
      level: "idea",
      title: `${zl(loose.reduce((a, i) => a + i.amount, 0))} zainwestowane bez celu`,
      body: `${loose.map((i) => i.name).join(", ")} – przypiszcie je do konkretnego celu w zakładce Cele. Wtedy widać, które cele są realnie bliżej, a pieniądze mają określony horyzont.`,
    });
  }

  const left = monthLeftover(s, today, profile);
  if (left.left > inc * 0.02) {
    const home = cushion ? `${cushion.emoji} ${cushion.name}` : "poduszkę albo najbliższy cel";
    out.push({
      id: "leftover",
      level: "idea",
      title: `Z ${left.label} zostało ${zl(left.left)}`,
      body: `To reszta po rachunkach i wpłatach. Najpierw dorzućcie ją do „${home}”, a drobną część (ok. ${zl(left.left * 0.2)}) zostawcie jako luz na nieprzewidziane.`,
    });
  } else if (left.left < -inc * 0.02) {
    out.push({
      id: "leftover",
      level: "warn",
      title: `${left.label} zjadł ${zl(-left.left)} ponad plan`,
      body: "W tym miesiącu ściągnijcie tę różnicę z wolnych środków albo z celu o najniższym priorytecie, zanim ruszycie poduszkę.",
    });
  }

  return finish(out);
}

export function buildChallenges(s: State, today: Date, profile: Owner = "shared"): Challenge[] {
  const mk = monthKey(today.getFullYear(), today.getMonth());
  const costs = monthEntries(s, today.getFullYear(), today.getMonth()).filter((e) => e.kind === "cost");
  const paid = costs.filter((e) => isPaid(s, mk, e.key)).length;
  const list: Challenge[] = [];
  if (costs.length) {
    const goal = Math.min(5, costs.length);
    list.push({
      id: "clear-five",
      title: "Challenge: pięć odhaczeń",
      detail: "Odhaczcie 5 płatności w tym miesiącu. Mały rytuał, a pasek na wydatkach rusza od razu.",
      progress: Math.min(paid, goal),
      goal,
      tab: "kalendarz",
    });
  }
  const extra = s.categories.find((c) => /dodatkow|nieprzewid/i.test(c.name));
  if (extra) {
    const inExtra = s.costs.filter((c) => c.categoryId === extra.id && !c.pooled);
    const planned = inExtra.reduce((a, c) => a + costViewAmount(c, profile, s, mk), 0);
    const spent = inExtra.filter((c) => isPaid(s, mk, c.id)).reduce((a, c) => a + costViewAmount(c, profile, s, mk), 0);
    if (planned > 0) {
      list.push({
        id: "extras-cap",
        title: "Challenge: dodatkowe w ryzach",
        detail: `Nieprzewidziane trzymajcie w zaplanowanej puli (${num(planned)}). Zostaje ${num(Math.max(0, planned - spent))}.`,
        progress: Math.max(0, planned - spent),
        goal: planned,
        tab: "wydatki",
      });
    }
  }
  return list;
}
