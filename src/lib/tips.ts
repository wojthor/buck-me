import {
  MONTHS,
  fmtDate,
  goalStatus,
  isPaid,
  monthEntries,
  monthKey,
  monthlyEq,
  nextDueMonth,
  summary,
  zl,
} from "./calc";
import type { State } from "./types";

export type Tip = { id: string; level: "alert" | "warn" | "idea" | "ok"; title: string; body: string };

const EMERGENCY = /podusz|awaryj|rezerw|bezpiecz/i;

export function buildTips(s: State, today: Date): Tip[] {
  const out: Tip[] = [];
  const sm = summary(s, today);
  const inc = sm.incomeTotal;

  if (inc <= 0) {
    out.push({ id: "noinc", level: "alert", title: "Wpiszcie dochody", body: "Bez dochodów nie policzę, ile Wam zostaje ani jak rozłożyć pieniądze. Dodajcie je na Pulpicie." });
    return out;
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
  const cushion = s.goals.find((g) => EMERGENCY.test(g.name));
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
      body: `Budżet ${zl(x.o.budget)}, odłożone ${zl(x.st.saved)} – brakuje ${zl(x.st.remaining)}. Jeśli to za dużo naraz, zmniejszcie budżet prezentów albo umówcie się w rodzinie na losowanie jednej osoby.`,
    });
  }

  // 8. cele z terminem
  for (const g of s.goals) {
    const st = goalStatus(g, s.investments, today);
    if (st.required != null && st.remaining > 0 && g.monthly + 1 < st.required) {
      const gap = st.required - g.monthly;
      out.push({
        id: "goal-" + g.id,
        level: "warn",
        title: `${g.emoji} ${g.name}: nie zdążycie na termin`,
        body: `Do ${g.deadline} potrzeba ${zl(st.required)} / mies., a planujecie ${zl(g.monthly)} (brakuje ${zl(gap)}). ${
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

  // 12. wspólne vs własne
  const ownTotal = Object.values(sm.ownCosts).reduce((a, b) => a + b, 0);
  if (ownTotal > 0 && s.persons.length >= 2) {
    out.push({
      id: "split",
      level: "idea",
      title: "Sprawiedliwy podział wspólnych kosztów",
      body:
        "Proponuję dokładać do wspólnego proporcjonalnie do dochodów: " +
        sm.split.map((x) => `${x.person.name} ${Math.round(x.ratio * 100)}% (${zl(x.share)})`).join(", ") +
        ". Własne wydatki każdy pokrywa sam – szczegóły w tabeli poniżej.",
    });
  }

  const order = { alert: 0, warn: 1, idea: 2, ok: 3 };
  return out.sort((a, b) => order[a.level] - order[b.level]);
}
