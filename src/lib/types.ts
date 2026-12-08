export type ID = string;

/** "shared" = wspólny wydatek, albo id osoby = jej własny wydatek */
export type Owner = "shared" | ID;

export type Person = { id: ID; name: string; color: string };

export type Income = { id: ID; personId: ID; name: string; amount: number };

export type Frequency = "monthly" | "quarterly" | "semiannual" | "yearly";

export type Category = {
  id: ID;
  name: string;
  emoji: string;
  color: string;
  /** potrzeby (needs) czy przyjemności (wants) – do zasady 50/30/20 */
  kind: "needs" | "wants";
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
};

export type Investment = {
  id: ID;
  name: string;
  kind: string;
  amount: number;
  goalId?: ID;
};

export type State = {
  version: 1;
  persons: Person[];
  incomes: Income[];
  categories: Category[];
  costs: CostItem[];
  occasions: Occasion[];
  goals: Goal[];
  investments: Investment[];
  /** klucz miesiąca "YYYY-MM" -> lista opłaconych pozycji (id kosztu albo "occ:<id>") */
  payments: Record<string, string[]>;
};
