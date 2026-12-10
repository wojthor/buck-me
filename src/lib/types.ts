export type ID = string;

/** "shared" = wspólny wydatek albo wspólna wpłata, albo id osoby */
export type Owner = "shared" | ID;

export type Payer = "shared" | ID;

export type Section = "monthly" | "yearly";

export type Person = { id: ID; name: string; color: string; emoji: string };

export type Income = { id: ID; personId: ID; name: string; amount: number };

export type Frequency = "monthly" | "quarterly" | "semiannual" | "yearly";

export type Category = {
  id: ID;
  name: string;
  emoji: string;
  color: string;
  /** potrzeby (needs) czy przyjemności (wants) – do zasady 50/30/20 */
  kind: "needs" | "wants";
  section: Section;
};

export type CostItem = {
  id: ID;
  categoryId: ID;
  name: string;
  emoji: string;
  amount: number;
  frequency: Frequency;
  /** dzień miesiąca płatności (opcjonalny) */
  dueDay?: number;
  /** miesiąc płatności 1-12 dla kosztów kwartalnych / półrocznych / rocznych */
  dueMonth?: number;
  ownerId: Owner;
  /** czeka w puli, dopóki nie trafi do kolumny */
  pooled?: boolean;
};

export type OccasionKind = "urodziny" | "swieta" | "rocznica" | "wydarzenie";

export type Occasion = {
  id: ID;
  name: string;
  emoji: string;
  kind: OccasionKind;
  month: number; // 1-12
  day: number;
  /** święto ruchome – data liczona co roku */
  movable?: "easter";
  /** powtarza się co roku (urodziny, święta) czy jednorazowe wydarzenie */
  yearly: boolean;
  /** rok dla wydarzenia jednorazowego */
  year?: number;
  budget: number;
  /** ile prezentów albo wydatków składa się na tę okazję */
  giftCount?: number;
  /** kwota na jeden prezent / wydatek */
  perGift?: number;
  /** ile już odłożone na najbliższy termin */
  saved: number;
  /** data (YYYY-MM-DD) terminu, na który jest odłożone `saved` */
  savedFor?: string;
  /** ile odłożono w danym miesiącu (żeby kwota "na ten miesiąc" się nie przeliczała) */
  savedMonth?: { key: string; amount: number };
};

export type Goal = {
  id: ID;
  name: string;
  emoji: string;
  target: number;
  /** gotówka / konto oszczędnościowe */
  saved: number;
  /** planowana miesięczna wpłata */
  monthly: number;
  /** termin YYYY-MM (opcjonalny) */
  deadline?: string;
  color: string;
  /** 1 = najważniejszy */
  priority: number;
};

export type Investment = {
  id: ID;
  name: string;
  kind: string;
  amount: number;
  goalId?: ID;
  ownerId: Owner;
  /** ile sztuk, np. obligacji */
  count?: number;
  /** okres, np. "4 lata" albo "6 mies." */
  period?: string;
  /** oprocentowanie w procentach */
  rate?: number;
  /** na co chcemy to przeznaczyć */
  purpose?: string;
};

export type State = {
  version: 2;
  persons: Person[];
  incomes: Income[];
  categories: Category[];
  costs: CostItem[];
  occasions: Occasion[];
  goals: Goal[];
  investments: Investment[];
  /** klucz miesiąca "YYYY-MM" -> lista opłaconych pozycji (id kosztu albo "occ:<id>") */
  payments: Record<string, string[]>;
  /** kto zapłacił daną pozycję w danym miesiącu */
  paidBy: Record<string, Record<string, Payer>>;
  /**
   * Faktyczny podział rachunku w danym miesiącu: koszt -> osoba -> kwota.
   * Brak wpisu = wspólny koszt po połowie.
   */
  splits: Record<string, Record<string, Record<ID, number>>>;
  /** ile każda osoba wpłaciła na cel (narastająco) */
  goalPaid: Record<ID, Record<ID, number>>;
  /** ile każda osoba wpłaciła na okazję (narastająco, na bieżący termin) */
  occasionPaid: Record<ID, Record<ID, number>>;
  /** kolor wersji wspólnej */
  jointColor: string;
};
